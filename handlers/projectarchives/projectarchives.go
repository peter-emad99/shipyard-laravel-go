package projectarchives

import (
	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageProject(&project)); err != nil {
		return web.Fail(err)
	}

	now := date.Now(r)
	if err := model.Update(r, &project, db.Values{"archived_at": now}); err != nil {
		return web.Fail(err)
	}

	actions.ForgetDashboardStats(r, models.CurrentUser(r).ID)
	inertia.Flash(r, "toast", "Project archived.")
	return web.RedirectRoute("projects.show", "project", &project)
}

func Destroy(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageProject(&project)); err != nil {
		return web.Fail(err)
	}

	if err := model.Update(r, &project, db.Values{"archived_at": nil}); err != nil {
		return web.Fail(err)
	}

	actions.ForgetDashboardStats(r, models.CurrentUser(r).ID)
	inertia.Flash(r, "toast", "Project restored.")
	return web.RedirectRoute("projects.show", "project", &project)
}
