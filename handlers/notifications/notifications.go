package notifications

import (
	"context"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/pagination"
	"go.laravel.com/web"

	"app/models"
)

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	userID := user.ID

	head.Merge(r, head.Head{Title: "Inbox"})

	return inertia.Render("Notifications/Index", inertia.Props{
		"items": inertia.Scroll(func(ctx context.Context) (*pagination.CursorPaginator[models.InboxItem], error) {
			return model.Query[models.InboxItem]().
				WhereEq("user_id", userID).
				OrderByDesc("id").
				CursorPaginate(ctx, r.Page(15))
		}),
	})
}
