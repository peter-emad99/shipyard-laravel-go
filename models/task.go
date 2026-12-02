package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/model"
)

type TaskStatus string

const (
	StatusTodo       TaskStatus = "todo"
	StatusInProgress TaskStatus = "in_progress"
	StatusReview     TaskStatus = "review"
	StatusDone       TaskStatus = "done"
)

type Priority string

const (
	PriorityLow    Priority = "low"
	PriorityMedium Priority = "medium"
	PriorityHigh   Priority = "high"
	PriorityUrgent Priority = "urgent"
)

type Task struct {
	ID          int64      `json:"id"`
	ProjectID   int64      `json:"project_id" search:"filterable"`
	CreatorID   int64      `json:"creator_id"`
	AssigneeID  *int64     `json:"assignee_id" search:"filterable"`
	Title       string     `json:"title" search:"text,weight=3"`
	Body        string     `json:"body" db:",default" search:"text"`
	Status      TaskStatus `json:"status" db:",default"`
	Priority    Priority   `json:"priority" db:",default"`
	DueOn       *date.Date `json:"due_on"`
	CompletedAt *time.Time `json:"completed_at"`
	CreatedAt   time.Time  `json:"created_at" search:"sortable"`
	UpdatedAt   time.Time  `json:"updated_at"`

	Project          *Project        `json:"project,omitzero" model:"belongs_to"`
	Creator          *User           `json:"creator,omitzero" model:"belongs_to,foreign_key=creator_id"`
	Assignee         *User           `json:"assignee,omitzero" model:"belongs_to,foreign_key=assignee_id"`
	Comments         []Comment       `json:"comments,omitzero" model:"has_many"`
	Attachments      []Attachment    `json:"attachments,omitzero" model:"has_many"`
	Checklist        []ChecklistItem `json:"checklist,omitzero" model:"has_many"`
	Activities       []Activity      `json:"activities,omitzero" model:"morph_many,name=subject"`
	CommentsCount    *int            `json:"comments_count,omitzero" model:"count"`
	AttachmentsCount *int            `json:"attachments_count,omitzero" model:"count"`
	ChecklistCount   *int            `json:"checklist_count,omitzero" model:"count"`
}

func (*Task) subject() {}

func (t *Task) Creating(_ context.Context) error {
	if t.Status == "" {
		t.Status = StatusTodo
	}
	if t.Priority == "" {
		t.Priority = PriorityMedium
	}

	return nil
}

func (t Task) IsDone() bool {
	return t.Status == StatusDone || t.CompletedAt != nil
}

func (t Task) Reviewers(ctx context.Context, project *Project) ([]User, error) {
	members, err := model.Related[ProjectMember](project, "members").
		Where("project_user.role", "<>", string(RoleViewer)).
		OrderBy("users.name").
		Get(ctx)
	if err != nil {
		return nil, err
	}

	reviewers := make([]User, 0, len(members))
	for _, m := range members {
		if t.AssigneeID != nil && m.ID == *t.AssigneeID && m.ID != project.OwnerID {
			continue
		}
		reviewers = append(reviewers, m.User)
	}

	return reviewers, nil
}

type ChecklistItem struct {
	ID     int64  `json:"id"`
	TaskID int64  `json:"task_id"`
	Title  string `json:"title"`
	Done   bool   `json:"done" db:",default"`

	Task *Task `json:"task,omitzero" model:"belongs_to"`
}

func ViewTask(ctx context.Context, task *Task) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin {
			return nil
		}

		project, err := model.Find[Project](ctx, task.ProjectID)
		if err != nil {
			return err
		}

		ok, err := project.HasMember(ctx, user.ID)
		if err != nil {
			return err
		}
		if !ok {
			return auth.DenyAsNotFound()
		}

		return nil
	}
}

func UpdateTask(ctx context.Context, task *Task) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin {
			return nil
		}

		project, err := model.Find[Project](ctx, task.ProjectID)
		if err != nil {
			return err
		}

		role, ok, err := project.RoleOf(ctx, user)
		if err != nil {
			return err
		}
		if !ok {
			return auth.DenyAsNotFound()
		}
		if role == RoleViewer {
			if task.AssigneeID != nil && *task.AssigneeID == user.ID {
				return nil
			}
			return auth.Deny("Viewers can only update tasks assigned to them.")
		}

		return nil
	}
}

func DeleteTask(ctx context.Context, task *Task) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin || task.CreatorID == user.ID {
			return nil
		}

		project, err := model.Find[Project](ctx, task.ProjectID)
		if err != nil {
			return err
		}

		if project.OwnerID == user.ID {
			return nil
		}

		return auth.Deny("Only the task creator or project owner can delete this task.")
	}
}

func ReviewTask(ctx context.Context, task *Task) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin {
			return nil
		}

		project, err := model.Find[Project](ctx, task.ProjectID)
		if err != nil {
			return err
		}

		role, ok, err := project.RoleOf(ctx, user)
		if err != nil {
			return err
		}
		if !ok {
			return auth.DenyAsNotFound()
		}
		if role == RoleOwner {
			return nil
		}
		if role == RoleEditor && (task.AssigneeID == nil || *task.AssigneeID != user.ID) {
			return nil
		}

		return auth.Deny("Only an uninvolved editor or the project owner can review this task.")
	}
}
