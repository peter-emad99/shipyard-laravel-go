package actions

import (
	"context"
	"fmt"

	"go.laravel.com/broadcast"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/model"
	"go.laravel.com/str"

	"app/events"
	"app/models"
	"app/support"
)

type ChecklistInput struct {
	Title string `json:"title"`
	Done  bool   `json:"done"`
}

// OnReviewEntered and OnReviewLeft are hooked up by bootstrap/workflows so actions stays acyclic.
var (
	OnReviewEntered func(ctx context.Context, task *models.Task) error
	OnReviewLeft    func(ctx context.Context, taskID int64, reason string) error
)

func CompleteTask(ctx context.Context, task *models.Task) error {
	now := date.Now(ctx)
	if err := model.Update(ctx, task, db.Values{
		"status":       models.StatusDone,
		"completed_at": now,
	}); err != nil {
		return err
	}

	return event.Dispatch(ctx, events.TaskCompleted{
		TaskID:      task.ID,
		CompletedBy: support.ActorID(ctx),
	})
}

func ReopenTask(ctx context.Context, task *models.Task) error {
	return model.Update(ctx, task, db.Values{
		"status":       models.StatusTodo,
		"completed_at": nil,
	})
}

func HandleTaskTransition(ctx context.Context, task *models.Task, oldStatus models.TaskStatus, oldAssignee *int64) error {
	if task.AssigneeID != nil && (oldAssignee == nil || *oldAssignee != *task.AssigneeID) {
		if err := event.Dispatch(ctx, events.TaskAssigned{
			TaskID:     task.ID,
			AssigneeID: *task.AssigneeID,
			AssignedBy: support.ActorID(ctx),
		}); err != nil {
			return err
		}
	}

	if oldStatus == models.StatusReview && task.Status != models.StatusReview && OnReviewLeft != nil {
		_ = OnReviewLeft(ctx, task.ID, "task left review status")
	}

	if oldStatus != models.StatusReview && task.Status == models.StatusReview && OnReviewEntered != nil {
		if err := OnReviewEntered(ctx, task); err != nil {
			return err
		}
	}

	if oldStatus != models.StatusDone && task.Status == models.StatusDone && task.CompletedAt == nil {
		return CompleteTask(ctx, task)
	}

	if oldStatus == models.StatusDone && task.Status != models.StatusDone && task.CompletedAt != nil {
		return model.Update(ctx, task, db.Values{"completed_at": nil})
	}

	return nil
}

func DuplicateTask(ctx context.Context, source *models.Task, creatorID int64) (models.Task, error) {
	items, err := model.Query[models.ChecklistItem]().
		WhereEq("task_id", source.ID).
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return models.Task{}, err
	}

	copyTask := model.Replicate(*source)
	copyTask.CreatorID = creatorID
	copyTask.Title = str.Limit("Copy of "+source.Title, 160)
	copyTask.Status = models.StatusTodo
	copyTask.CompletedAt = nil

	err = db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Create(ctx, &copyTask); err != nil {
			return err
		}

		for _, item := range items {
			cloned := models.ChecklistItem{
				TaskID: copyTask.ID,
				Title:  item.Title,
				Done:   false,
			}
			if err := model.Create(ctx, &cloned); err != nil {
				return err
			}
		}

		return nil
	})

	return copyTask, err
}

func ReplaceChecklist(ctx context.Context, task *models.Task, items []ChecklistInput) error {
	err := db.Transaction(ctx, func(ctx context.Context) error {
		if _, err := model.Query[models.ChecklistItem]().WhereEq("task_id", task.ID).Delete(ctx); err != nil {
			return err
		}

		for _, item := range items {
			row := models.ChecklistItem{
				TaskID: task.ID,
				Title:  item.Title,
				Done:   item.Done,
			}
			if err := model.Create(ctx, &row); err != nil {
				return err
			}
		}

		return nil
	})
	if err != nil {
		return err
	}

	return event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "checklist",
		ActorID:   support.ActorID(ctx),
		Actor:     support.ActorName(ctx),
		Summary:   fmt.Sprintf("updated checklist on %q", task.Title),
	})
}
