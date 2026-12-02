package support

import (
	"context"

	"go.laravel.com/log"
	"go.laravel.com/model"

	"app/models"
)

func WithActor(ctx context.Context, userID int64) context.Context {
	return log.WithHidden(ctx, "actor_id", userID)
}

func ActorID(ctx context.Context) *int64 {
	if id, ok := log.Hidden[int64](ctx, "actor_id"); ok && id > 0 {
		return &id
	}

	if user := models.CurrentUser(ctx); user != nil {
		id := user.ID
		return &id
	}

	return nil
}

func ActorName(ctx context.Context) string {
	id := ActorID(ctx)
	if id == nil {
		return "Someone"
	}

	user, err := model.Find[models.User](ctx, *id)
	if err != nil {
		return "Someone"
	}

	return user.Name
}
