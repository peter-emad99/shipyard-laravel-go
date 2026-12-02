package models

import (
	"context"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/crypt"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/str"
)

type MemberRole string

const (
	RoleOwner  MemberRole = "owner"
	RoleEditor MemberRole = "editor"
	RoleViewer MemberRole = "viewer"
)

func (r MemberRole) Label() string {
	switch r {
	case RoleOwner:
		return "an owner"
	case RoleEditor:
		return "an editor"
	case RoleViewer:
		return "a viewer"
	default:
		return string(r)
	}
}

var AllowedProjectColors = []string{"indigo", "emerald", "amber", "rose", "sky", "violet"}

type Membership struct {
	Role      MemberRole `json:"role"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`
}

type ProjectMember struct {
	User
	Join Membership `json:"join" model:"join"`
}

type UserProject struct {
	Project
	Join Membership `json:"join" model:"join"`
}

type Project struct {
	ID            int64                    `json:"id"`
	OwnerID       int64                    `json:"owner_id"`
	Name          string                   `json:"name"`
	Slug          string                   `json:"slug"`
	Description   *string                  `json:"description"`
	Color         string                   `json:"color" db:",default"`
	WebhookURL    *string                  `json:"webhook_url"`
	WebhookSecret *crypt.Encrypted[string] `json:"-"`
	WaitForChecks bool                     `json:"wait_for_checks" db:",default"`
	ArchivedAt    *time.Time               `json:"archived_at"`
	CreatedAt     time.Time                `json:"created_at"`
	UpdatedAt     time.Time                `json:"updated_at"`

	Owner          *User           `json:"owner,omitzero" model:"belongs_to,foreign_key=owner_id"`
	Members        []ProjectMember `json:"members,omitzero" model:"belongs_to_many,table=project_user,parent_column=project_id,related_column=user_id"`
	Tasks          []Task          `json:"tasks,omitzero" model:"has_many"`
	OpenTasks      []Task          `json:"open_tasks,omitzero" model:"has_many,scope=Open"`
	LatestTask     *Task           `json:"latest_task,omitzero" model:"has_one,of_many=latest"`
	Activities     []Activity      `json:"activities,omitzero" model:"morph_many,name=subject"`
	MembersCount   *int            `json:"members_count,omitzero" model:"count"`
	TasksCount     *int            `json:"tasks_count,omitzero" model:"count"`
	OpenTasksCount *int            `json:"open_tasks_count,omitzero" model:"count"`
}

func (*Project) subject() {}

func (Project) RouteKeyName() string {
	return "slug"
}

func (p *Project) Creating(_ context.Context) error {
	if p.Color == "" {
		p.Color = "indigo"
	}

	if p.Slug == "" {
		base := str.Slug(p.Name)
		if base == "" {
			base = "project"
		}
		p.Slug = base + "-" + strings.ToLower(str.Random(6))
	}

	return nil
}

func (p Project) IsArchived() bool {
	return p.ArchivedAt != nil
}

func (p Project) HasMember(ctx context.Context, userID int64) (bool, error) {
	return db.Table("project_user").
		WhereEq("project_id", p.ID).
		WhereEq("user_id", userID).
		Exists(ctx)
}

func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error) {
	if user == nil {
		return "", false, nil
	}

	type row struct {
		Role MemberRole `db:"role"`
	}

	r, err := db.SelectOne[row](ctx, "select role from project_user where project_id = ? and user_id = ?", p.ID, user.ID)
	if err != nil {
		if db.IsNotFound(err) {
			return "", false, nil
		}
		return "", false, err
	}

	return r.Role, true, nil
}

func ActiveProjects(q *model.Builder[Project]) *model.Builder[Project] {
	return q.WhereNull("archived_at")
}

func ViewProject(ctx context.Context, project *Project) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin {
			return nil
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

func UpdateProject(ctx context.Context, project *Project) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin {
			return nil
		}

		role, ok, err := project.RoleOf(ctx, user)
		if err != nil {
			return err
		}
		if !ok {
			return auth.DenyAsNotFound()
		}
		if role == RoleViewer {
			return auth.Deny("Viewers can't change this project.")
		}

		return nil
	}
}

func ManageProject(project *Project) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin || user.ID == project.OwnerID {
			return nil
		}

		return auth.Deny("Only the project owner can do that.")
	}
}
