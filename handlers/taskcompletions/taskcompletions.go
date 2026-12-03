package taskcompletions

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	if err := actions.CompleteTask(r, &task); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Task completed.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	if err := actions.ReopenTask(r, &task); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Task reopened.")
	return web.Back()
}
