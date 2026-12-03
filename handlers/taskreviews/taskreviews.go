package taskreviews

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"go.laravel.com/workflow"

	"app/models"
	"app/workflows"
)

type ReviewForm struct {
	Decision string `json:"decision"`
	Note     string `json:"note"`
}

func (f *ReviewForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Decision, rule.Required, rule.In("approve", "changes")),
		rule.Field(&f.Note, rule.When(f.Decision == "changes", rule.Required), rule.Max(1000)),
	)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ReviewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	form, err := r.ValidateIn[ReviewForm]("review")
	if err != nil {
		return web.Fail(err)
	}

	decision := workflows.ReviewDecision{
		Approved:   form.Decision == "approve",
		ReviewerID: user.ID,
		Note:       form.Note,
	}

	outcome, err := workflow.Resume(r, workflows.ReviewDecisionToken(task.ID), decision)
	if err != nil {
		return web.Fail(err)
	}

	if outcome == workflow.ResumeNotFound {
		inertia.Flash(r, "toast", "No active review workflow is waiting for this task.")
		return web.Back()
	}

	if decision.Approved {
		inertia.Flash(r, "toast", "Approval recorded.")
	} else {
		inertia.Flash(r, "toast", "Changes requested.")
	}

	return web.Back()
}
