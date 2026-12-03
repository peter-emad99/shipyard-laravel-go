package tasks

import (
	"context"
	"fmt"
	"slices"
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/broadcast"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/pagination"
	"go.laravel.com/search"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
	"go.laravel.com/workflow"

	"app/actions"
	"app/events"
	"app/models"
	"app/support"
	"app/workflows"
)

type IndexFilters struct {
	Query    string `json:"q"`
	Status   string `json:"status"`
	Priority string `json:"priority"`
	Scope    string `json:"scope"`
}

type ShowQuery struct {
	Before int64 `json:"before"`
}

type CommentLikeSummary struct {
	CommentID int64 `json:"comment_id"`
	Count     int64 `json:"count"`
	Mine      bool  `json:"mine"`
}

type UpdateTaskForm struct {
	Title      validation.Sometimes[string]     `json:"title"`
	Body       validation.Sometimes[*string]    `json:"body"`
	Status     validation.Sometimes[string]     `json:"status"`
	Priority   validation.Sometimes[string]     `json:"priority"`
	AssigneeID validation.Sometimes[*int64]     `json:"assignee_id"`
	DueOn      validation.Sometimes[*date.Date] `json:"due_on"`
}

func (f *UpdateTaskForm) Rules() validation.Rules {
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
		rule.Field(&f.AssigneeID, model.Exists[models.User]()),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	filters, err := r.Query[IndexFilters]()
	if err != nil {
		return web.Fail(err)
	}

	if filters.Scope == "" {
		filters.Scope = "assigned"
	}

	projectIDs, err := userProjectIDs(r, user)
	if err != nil {
		return web.Fail(err)
	}

	q := model.Query[models.Task]().
		With("project", "assignee", "creator").
		WithCount("comments", "checklist").
		OrderBy("completed_at").
		OrderBy("due_on").
		OrderByDesc("id")

	if !user.IsAdmin {
		if len(projectIDs) == 0 {
			q = q.WhereEq("id", -1)
		} else {
			q = q.WhereIn("project_id", projectIDs)
		}
	}

	switch filters.Scope {
	case "assigned":
		q = q.WhereEq("assignee_id", user.ID)
	case "created":
		q = q.WhereEq("creator_id", user.ID)
	}

	if filters.Status != "" {
		q = q.WhereEq("status", filters.Status)
	}
	if filters.Priority != "" {
		q = q.WhereEq("priority", filters.Priority)
	}

	var page *pagination.Paginator[models.Task]
	if term := strings.TrimSpace(filters.Query); term != "" {
		matchingIDs, err := q.Pluck[int64](r, "id")
		if err != nil {
			return web.Fail(err)
		}
		if len(matchingIDs) == 0 {
			page, err = model.Query[models.Task]().WhereEq("id", -1).Paginate(r, r.Page(12))
		} else {
			page, err = search.Query[models.Task](term).
				WhereIn("id", matchingIDs).
				With("project", "assignee", "creator").
				Paginate(r, r.Page(12))
		}
		if err != nil {
			return web.Fail(err)
		}
	} else {
		page, err = q.Paginate(r, r.Page(12))
		if err != nil {
			return web.Fail(err)
		}
	}
	page = page.WithQueryString().OnEachSide(1)

	head.Merge(r, head.Head{Title: "Tasks"})

	return inertia.Render("Tasks/Index", inertia.Props{
		"tasks":   page,
		"filters": filters,
		"projects": inertia.Lazy(func(ctx context.Context) ([]models.Project, error) {
			pq := model.Query[models.Project]().WhereNull("archived_at").OrderBy("name")
			if !user.IsAdmin {
				pq = pq.WhereHas("members", func(m *model.Builder[models.User]) *model.Builder[models.User] {
					return m.WhereEq("users.id", user.ID).Where("project_user.role", "<>", string(models.RoleViewer))
				})
			}
			return pq.Get(ctx)
		}),
	})
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	query, err := r.Query[ShowQuery]()
	if err != nil {
		return web.Fail(err)
	}

	project, err := model.Find[models.Project](r, task.ProjectID)
	if err != nil {
		return web.Fail(err)
	}

	canUpdate, err := auth.Can(r, models.UpdateTask(r, &task))
	if err != nil {
		return web.Fail(err)
	}
	canDelete, err := auth.Can(r, models.DeleteTask(r, &task))
	if err != nil {
		return web.Fail(err)
	}
	canReview, err := auth.Can(r, models.ReviewTask(r, &task))
	if err != nil {
		return web.Fail(err)
	}

	memberRows, err := model.Related[models.User](&project, "members").OrderBy("users.name").Get(r)
	if err != nil {
		return web.Fail(err)
	}
	members := make([]models.UserSummary, 0, len(memberRows))
	for _, m := range memberRows {
		members = append(members, m.Summary())
	}

	taskID := task.ID
	userID := user.ID
	before := query.Before
	taskChannel := broadcast.Private(fmt.Sprintf("tasks.%d", taskID))

	commentsProp := inertia.Lazy(func(ctx context.Context) ([]models.CommentEntry, error) {
		return loadCommentsWindow(ctx, taskID, before, 10)
	}).Merge().MatchOn("id")
	if before > 0 {
		commentsProp = commentsProp.Prepend()
	}

	head.Merge(r, head.Head{Title: task.Title})

	return inertia.Render("Tasks/Show", inertia.Props{
		"project": project,
		"members": members,
		"me":      user.Summary(),
		"can": map[string]bool{
			"update": canUpdate && !project.IsArchived(),
			"delete": canDelete,
			"review": canReview,
		},
		"review_pending": inertia.Lazy(func(ctx context.Context) (bool, error) {
			_, ok, err := workflow.WaitingFor(ctx, workflows.ReviewDecisionToken(taskID))
			return ok, err
		}).LiveOn(taskChannel, events.TaskChanged{}),
		"checks_pending": inertia.Lazy(func(ctx context.Context) (bool, error) {
			_, ok, err := workflow.WaitingFor(ctx, workflows.ReviewChecksToken(taskID))
			return ok, err
		}).LiveOn(taskChannel, events.TaskChanged{}),
		"checklist": inertia.Lazy(func(ctx context.Context) ([]models.ChecklistItem, error) {
			return model.Query[models.ChecklistItem]().WhereEq("task_id", taskID).OrderBy("id").Get(ctx)
		}).LiveOn(taskChannel, events.TaskChanged{}),
		"task": inertia.Lazy(func(ctx context.Context) (models.Task, error) {
			return model.Query[models.Task]().
				With("project", "creator", "assignee", "checklist", "attachments.user").
				Find(ctx, taskID)
		}).LiveOn(taskChannel, events.TaskChanged{}),
		"comments": commentsProp,
		"comments_total": inertia.Lazy(func(ctx context.Context) (int, error) {
			return model.Query[models.Comment]().WhereEq("task_id", taskID).Count(ctx)
		}),
		"likes": inertia.Lazy(func(ctx context.Context) ([]CommentLikeSummary, error) {
			return loadLikesSummary(ctx, taskID, userID)
		}).LiveOn(taskChannel, events.CommentLikesChanged{}),
		"activity": inertia.Defer(func(ctx context.Context) ([]models.ActivityEntry, error) {
			list, err := model.Query[models.Activity]().
				With("user", "subject").
				WhereEq("subject_type", "task").
				WhereEq("subject_id", taskID).
				OrderByDesc("id").
				Limit(20).
				Get(ctx)
			if err != nil {
				return nil, err
			}
			return models.DescribeActivities(ctx, list), nil
		}).LiveOn(taskChannel, events.TaskChanged{}),
	})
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
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before updating its tasks."))
	}

	form, err := r.Validate[UpdateTaskForm]()
	if err != nil {
		return web.Fail(err)
	}

	oldStatus := task.Status
	oldAssignee := task.AssigneeID

	values := db.Values{}
	if form.Title.Present {
		values["title"] = form.Title.Value
	}
	if form.Body.Present {
		if form.Body.Value != nil {
			values["body"] = *form.Body.Value
		} else {
			values["body"] = ""
		}
	}
	if form.Status.Present {
		values["status"] = form.Status.Value
	}
	if form.Priority.Present {
		values["priority"] = form.Priority.Value
	}
	if form.AssigneeID.Present {
		if form.AssigneeID.Value != nil {
			ok, err := project.HasMember(r, *form.AssigneeID.Value)
			if err != nil {
				return web.Fail(err)
			}
			if !ok {
				return web.Invalid("assignee_id", "The assignee must be a member of this project.")
			}
		}
		values["assignee_id"] = form.AssigneeID.Value
	}
	if form.DueOn.Present {
		values["due_on"] = form.DueOn.Value
	}

	if len(values) > 0 {
		if err := model.Update(r, &task, values); err != nil {
			return web.Fail(err)
		}
	}

	if err := actions.HandleTaskTransition(r, &task, oldStatus, oldAssignee); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.DeleteTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	project, err := model.Find[models.Project](r, task.ProjectID)
	if err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &task); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", fmt.Sprintf("Deleted %q.", task.Title))
	return web.RedirectRoute("projects.show", "project", &project)
}

func userProjectIDs(ctx context.Context, user *models.User) ([]int64, error) {
	rows, err := db.Select[struct {
		ProjectID int64 `db:"project_id"`
	}](ctx, "select project_id from project_user where user_id = ?", user.ID)
	if err != nil {
		return nil, err
	}

	ids := make([]int64, 0, len(rows))
	for _, r := range rows {
		ids = append(ids, r.ProjectID)
	}
	return ids, nil
}

func loadCommentsWindow(ctx context.Context, taskID, before int64, limit int) ([]models.CommentEntry, error) {
	q := model.Query[models.Comment]().
		WhereEq("task_id", taskID).
		With("user").
		OrderByDesc("id").
		Limit(limit)

	if before > 0 {
		q = q.Where("id", "<", before)
	}

	rows, err := q.Get(ctx)
	if err != nil {
		return nil, err
	}

	slices.Reverse(rows)
	entries := make([]models.CommentEntry, 0, len(rows))
	for _, c := range rows {
		var u models.User
		if c.User != nil {
			u = *c.User
		}
		entries = append(entries, c.Entry(ctx, u))
	}

	return entries, nil
}

func loadLikesSummary(ctx context.Context, taskID, userID int64) ([]CommentLikeSummary, error) {
	type row struct {
		CommentID int64 `db:"comment_id"`
		Count     int64 `db:"likes_count"`
		Mine      int   `db:"mine"`
	}

	rows, err := db.Select[row](ctx, `
		select c.id as comment_id,
		       c.likes_count,
		       case when cl.id is not null then 1 else 0 end as mine
		from comments c
		left join comment_likes cl on cl.comment_id = c.id and cl.user_id = ?
		where c.task_id = ?
		order by c.id asc
	`, userID, taskID)
	if err != nil {
		return nil, err
	}

	out := make([]CommentLikeSummary, 0, len(rows))
	for _, r := range rows {
		out = append(out, CommentLikeSummary{
			CommentID: r.CommentID,
			Count:     r.Count,
			Mine:      r.Mine == 1,
		})
	}
	return out, nil
}
