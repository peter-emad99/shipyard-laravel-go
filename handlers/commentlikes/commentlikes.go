package commentlikes

import (
	"context"

	"go.laravel.com/auth"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/events"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	comment, err := model.FromRoute[models.Comment](r, "comment")
	if err != nil {
		return web.Fail(err)
	}

	task, err := model.Find[models.Task](r, comment.TaskID)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	var changed bool
	err = db.TransactionWithAttempts(r, 3, func(ctx context.Context) error {
		locked, err := model.Query[models.Comment]().LockForUpdate().Find(ctx, comment.ID)
		if err != nil {
			return err
		}

		_, created, err := model.FirstOrCreate[models.CommentLike](ctx,
			db.Values{"comment_id": locked.ID, "user_id": user.ID},
			nil,
		)
		if err != nil {
			return err
		}

		if created {
			if err := model.Increment(ctx, &locked, "likes_count", 1); err != nil {
				return err
			}
			changed = true
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	if changed {
		_ = event.Dispatch(broadcast.ToOthers(r), events.CommentLikesChanged{TaskID: comment.TaskID})
	}

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	comment, err := model.FromRoute[models.Comment](r, "comment")
	if err != nil {
		return web.Fail(err)
	}

	task, err := model.Find[models.Task](r, comment.TaskID)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	var changed bool
	err = db.TransactionWithAttempts(r, 3, func(ctx context.Context) error {
		locked, err := model.Query[models.Comment]().LockForUpdate().Find(ctx, comment.ID)
		if err != nil {
			return err
		}

		deleted, err := model.Query[models.CommentLike]().
			WhereEq("comment_id", locked.ID).
			WhereEq("user_id", user.ID).
			Delete(ctx)
		if err != nil {
			return err
		}

		if deleted > 0 && locked.LikesCount > 0 {
			if err := model.Decrement(ctx, &locked, "likes_count", 1); err != nil {
				return err
			}
			changed = true
		}

		return nil
	})
	if err != nil {
		return web.Fail(err)
	}

	if changed {
		_ = event.Dispatch(broadcast.ToOthers(r), events.CommentLikesChanged{TaskID: comment.TaskID})
	}

	return web.Back()
}
