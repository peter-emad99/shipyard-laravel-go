package taskcopies

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/support"
)

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	project, err := model.Find[models.Project](r, task.ProjectID)
	if err != nil {
		return web.Fail(err)
	}
	if project.IsArchived() {
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before duplicating tasks."))
	}

	copied, err := actions.DuplicateTask(r, &task, user.ID)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Task duplicated.")
	return web.RedirectRoute("tasks.show", "task", copied.ID)
}
