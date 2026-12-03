package projecttasks

import (
	"fmt"

	"go.laravel.com/auth"
	"go.laravel.com/date"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/models"
	"app/support"
)

type StoreTaskForm struct {
	Title      string     `json:"title"`
	Body       string     `json:"body"`
	Status     string     `json:"status"`
	Priority   string     `json:"priority"`
	AssigneeID *int64     `json:"assignee_id"`
	DueOn      *date.Date `json:"due_on"`
}

func (f *StoreTaskForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Title, rule.Required, rule.Max(160)),
		rule.Field(&f.Body, rule.Max(10000)),
		rule.Field(&f.Status, rule.In(
			string(models.StatusTodo),
			string(models.StatusInProgress),
			string(models.StatusReview),
			string(models.StatusDone),
		)),
		rule.Field(&f.Priority, rule.In(
			string(models.PriorityLow),
			string(models.PriorityMedium),
			string(models.PriorityHigh),
			string(models.PriorityUrgent),
		)),
		rule.Field(&f.DueOn, rule.TodayOrAfter),
		rule.Field(&f.AssigneeID, model.Exists[models.User]()),
	)
}

func Index(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	items := model.Query[models.Task]().
		WhereEq("project_id", project.ID).
		OrderBy("id").
		LazyByID(r, 200)

	return (web.JSONStream[models.Task]{
		Key:   "tasks",
		Items: items,
	}).Response().WithHeader("Content-Disposition", fmt.Sprintf(`attachment; filename="%s.json"`, project.Slug))
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	if project.IsArchived() {
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before adding new tasks."))
	}

	form, err := r.ValidateIn[StoreTaskForm]("task")
	if err != nil {
		return web.Fail(err)
	}

	if form.AssigneeID != nil {
		ok, err := project.HasMember(r, *form.AssigneeID)
		if err != nil {
			return web.Fail(err)
		}
		if !ok {
			return web.Invalid("assignee_id", "The assignee must be a member of this project.")
		}
	}

	status := models.TaskStatus(form.Status)
	if status == "" {
		status = models.StatusTodo
	}
	priority := models.Priority(form.Priority)
	if priority == "" {
		priority = models.PriorityMedium
	}

	task := models.Task{
		ProjectID:  project.ID,
		CreatorID:  user.ID,
		AssigneeID: form.AssigneeID,
		Title:      form.Title,
		Body:       form.Body,
		Status:     status,
		Priority:   priority,
		DueOn:      form.DueOn,
	}
	if err := model.Create(r, &task); err != nil {
		return web.Fail(err)
	}

	if err := actions.HandleTaskTransition(r, &task, models.StatusTodo, nil); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Task created.")
	return web.Back()
}
