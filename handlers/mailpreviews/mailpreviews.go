package mailpreviews

import (
	"go.laravel.com/mail"
	"go.laravel.com/urls"
	"go.laravel.com/web"

	"app/mails"
	"app/models"
)

func Welcome(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	rendered, err := mail.Render(r, mails.Welcome{
		UserName:     user.Name,
		DashboardURL: urls.To(r, "/dashboard"),
	})
	if err != nil {
		return web.Fail(err)
	}

	return web.HTML(rendered.HTML)
}

func DueSoon(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	rendered, err := mail.Render(r, mails.DueSoon{
		UserName: user.Name,
		Tasks: []models.Task{
			{Title: "Ship real-time project activity stream", Priority: models.PriorityUrgent},
			{Title: "Review API rate limit documentation", Priority: models.PriorityMedium},
		},
		TasksURL: urls.To(r, "/tasks"),
	})
	if err != nil {
		return web.Fail(err)
	}

	return web.HTML(rendered.HTML)
}
