package readnotifications

import (
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/events"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	now := date.Now(r)

	if _, err := model.Query[models.InboxItem]().
		WhereEq("user_id", user.ID).
		WhereNull("read_at").
		Update(r, db.Values{"read_at": now}); err != nil {
		return web.Fail(err)
	}

	_ = event.Dispatch(r, events.InboxUpdated{UserID: user.ID})
	inertia.Flash(r, "toast", "All notifications marked as read.")
	return web.Back()
}
