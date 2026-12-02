package actions

import (
	"context"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

func CompleteTask(ctx context.Context, task *models.Task) error {
	now := date.Now(ctx)
	return model.Update(ctx, task, db.Values{
		"status":       models.StatusDone,
		"completed_at": now,
	})
}

func ReopenTask(ctx context.Context, task *models.Task) error {
	return model.Update(ctx, task, db.Values{
		"status":       models.StatusTodo,
		"completed_at": nil,
	})
}
