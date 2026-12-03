package taskcomments

import (
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type StoreCommentForm struct {
	Body string `json:"body"`
}

func (f *StoreCommentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Body, rule.Required, rule.Max(2000)),
	)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	form, err := r.ValidateIn[StoreCommentForm]("comment")
	if err != nil {
		return web.Fail(err)
	}

	comment := models.Comment{
		TaskID: task.ID,
		UserID: user.ID,
		Body:   form.Body,
	}
	if err := model.Create(r, &comment); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	comment, err := model.FromRoute[models.Comment](r, "comment")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeleteComment(&comment)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &comment); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}
