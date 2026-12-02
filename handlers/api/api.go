package api

import (
	"net/http"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/support"
)

type TasksQuery struct {
	Status string `json:"status"`
}

func Version(*web.Request) *web.Response {
	return web.JSON(map[string]string{"laravel": laravel.Version})
}

func Me(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	return web.JSON(user.Summary())
}

func Tasks(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	filters, err := r.Query[TasksQuery]()
	if err != nil {
		return web.Fail(err)
	}

	q := model.Query[models.Task]().
		WhereEq("assignee_id", user.ID).
		OrderByDesc("id")

	if filters.Status != "" {
		q = q.WhereEq("status", filters.Status)
	}

	page, err := q.Paginate(r, r.Page(25))
	if err != nil {
		return web.Fail(err)
	}

	return web.JSON(page)
}

func CompleteTask(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	ctx := support.WithActor(r.Context(), user.ID)
	if err := actions.CompleteTask(ctx, &task); err != nil {
		return web.Fail(err)
	}

	return web.JSON(map[string]any{
		"id":           task.ID,
		"completed_at": task.CompletedAt,
	}).WithStatus(http.StatusCreated)
}
