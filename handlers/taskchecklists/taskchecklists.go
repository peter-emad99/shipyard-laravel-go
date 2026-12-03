package taskchecklists

import (
	"go.laravel.com/auth"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/support"
)

type ChecklistItemForm struct {
	Title string `json:"title"`
	Done  bool   `json:"done"`
}

func (f *ChecklistItemForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(120)),
	)
}

type UpdateChecklistForm struct {
	Items []ChecklistItemForm `json:"items"`
}

func (f *UpdateChecklistForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Items, rule.Max(20)),
	)
}

func Update(r *web.Request) *web.Response {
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
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before editing checklists."))
	}

	form, err := r.ValidateIn[UpdateChecklistForm]("checklist")
	if err != nil {
		return web.Fail(err)
	}

	items := make([]actions.ChecklistInput, 0, len(form.Items))
	for _, item := range form.Items {
		items = append(items, actions.ChecklistInput{
			Title: item.Title,
			Done:  item.Done,
		})
	}

	if err := actions.ReplaceChecklist(r, &task, items); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}
