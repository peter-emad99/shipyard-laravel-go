package taskapprovals

import (
	"net/http"
	"strconv"

	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"
	"go.laravel.com/workflow"

	"app/models"
	"app/workflows"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	reviewerID, err := strconv.ParseInt(r.PathValue("reviewer"), 10, 64)
	if err != nil || user.ID != reviewerID {
		return web.Abort(http.StatusForbidden)
	}

	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	res, err := workflow.Accept[workflows.ReviewDecision](r)
	if err != nil {
		return web.Fail(err)
	}

	if res.Outcome == workflow.ResumeNotFound {
		inertia.Flash(r, "toast", "This review has already finished or been cancelled.")
	} else {
		inertia.Flash(r, "toast", "Thanks! Your approval was recorded.")
	}

	return web.RedirectRoute("tasks.show", "task", task.ID)
}
