package projects

import (
	"context"
	"strings"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/broadcast"
	"go.laravel.com/crypt"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/events"
	"app/models"
	"app/support"
)

type IndexFilters struct {
	Search   string `json:"search"`
	Archived bool   `json:"archived"`
}

type ShowFilters struct {
	Status   string `json:"status"`
	Priority string `json:"priority"`
	Search   string `json:"search"`
}

type StoreProjectForm struct {
	Name        string  `json:"name"`
	Description *string `json:"description"`
	Color       string  `json:"color"`
}

func (f *StoreProjectForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Description, rule.Max(1000)),
		rule.Field(&f.Color, rule.In(models.AllowedProjectColors...)),
	)
}

type UpdateProjectForm struct {
	Name          string  `json:"name"`
	Description   *string `json:"description"`
	Color         string  `json:"color"`
	WebhookURL    *string `json:"webhook_url"`
	WebhookSecret *string `json:"webhook_secret"`
	WaitForChecks bool    `json:"wait_for_checks"`
}

func (f *UpdateProjectForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Description, rule.Max(1000)),
		rule.Field(&f.Color, rule.Required, rule.In(models.AllowedProjectColors...)),
		rule.Field(&f.WebhookURL, rule.URL, rule.Func(func(_ context.Context, field validation.Field) error {
			s := field.String()
			if s != "" && !strings.HasPrefix(strings.ToLower(s), "https://") {
				return field.Fail("The webhook URL must use HTTPS.")
			}
			return nil
		})),
		rule.Field(&f.WebhookSecret, rule.Min(16), rule.Max(255)),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	filters, err := r.Query[IndexFilters]()
	if err != nil {
		return web.Fail(err)
	}

	q := model.Query[models.Project]().
		With("owner", "latest_task").
		WithCount("tasks", "open_tasks", "members").
		OrderByDesc("updated_at").
		OrderByDesc("id")

	if !user.IsAdmin {
		q = q.WhereHas("members", func(m *model.Builder[models.User]) *model.Builder[models.User] {
			return m.WhereEq("users.id", user.ID)
		})
	}

	if filters.Archived {
		q = q.WhereNotNull("archived_at")
	} else {
		q = q.WhereNull("archived_at")
	}

	if search := strings.TrimSpace(filters.Search); search != "" {
		q = q.WhereLike("name", "%"+search+"%", false)
	}

	projects, err := q.Get(r)
	if err != nil {
		return web.Fail(err)
	}

	title := "Projects"
	if filters.Archived {
		title = "Archived projects"
	}
	head.Merge(r, head.Head{Title: title})

	return inertia.Render("Projects/Index", inertia.Props{
		"projects": projects,
		"filters":  filters,
		"colors":   models.AllowedProjectColors,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	form, err := r.Validate[StoreProjectForm]()
	if err != nil {
		return web.Fail(err)
	}

	color := form.Color
	if color == "" {
		color = "indigo"
	}

	project := models.Project{
		Name:        form.Name,
		Description: form.Description,
		Color:       color,
	}
	if err := actions.CreateProject(r, user, &project); err != nil {
		return web.Fail(err)
	}

	support.RememberRecentProject(r, &project)
	inertia.Flash(r, "toast", "Project created.")

	return web.RedirectRoute("projects.show", "project", &project)
}

func Show(r *web.Request) *web.Response {
	return RenderView(r, "list")
}

func RenderView(r *web.Request, view string) *web.Response {
	user := models.CurrentUser(r)
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	filters, err := r.Query[ShowFilters]()
	if err != nil {
		return web.Fail(err)
	}

	if !r.IsPrefetch() {
		support.RememberRecentProject(r, &project)
	}

	role, hasRole, err := project.RoleOf(r, user)
	if err != nil {
		return web.Fail(err)
	}
	if !hasRole && user.IsAdmin {
		role = models.RoleOwner
	}

	canUpdate, err := auth.Can(r, models.UpdateProject(r, &project))
	if err != nil {
		return web.Fail(err)
	}
	canManage, err := auth.Can(r, models.ManageProject(&project))
	if err != nil {
		return web.Fail(err)
	}

	projectID := project.ID
	projectChannel := broadcast.Private("projects." + formatID(projectID))

	desc := ""
	if project.Description != nil {
		desc = *project.Description
	}
	head.Merge(r, head.Head{Title: project.Name, Description: desc})

	return inertia.Render("Projects/Show", inertia.Props{
		"view": view,
		"role": role,
		"can": map[string]bool{
			"update": canUpdate && !project.IsArchived(),
			"manage": canManage,
		},
		"filters": filters,
		"project": inertia.Lazy(func(ctx context.Context) (models.Project, error) {
			return model.Query[models.Project]().With("owner").Find(ctx, projectID)
		}).LiveOn(projectChannel, events.ProjectChanged{}),
		"members": inertia.Lazy(func(ctx context.Context) ([]models.ProjectMember, error) {
			p := models.Project{ID: projectID}
			return model.Related[models.ProjectMember](&p, "members").OrderBy("users.name").Get(ctx)
		}).LiveOn(projectChannel, events.ProjectChanged{}),
		"tasks": inertia.Lazy(func(ctx context.Context) ([]models.Task, error) {
			q := model.Query[models.Task]().
				WhereEq("project_id", projectID).
				With("assignee", "creator").
				WithCount("comments", "attachments", "checklist").
				OrderBy("completed_at").
				OrderBy("due_on").
				OrderByDesc("id")
			if filters.Status != "" {
				q = q.WhereEq("status", filters.Status)
			}
			if filters.Priority != "" {
				q = q.WhereEq("priority", filters.Priority)
			}
			if s := strings.TrimSpace(filters.Search); s != "" {
				q = q.WhereLike("title", "%"+s+"%", false)
			}
			return q.Get(ctx)
		}).LiveOn(projectChannel, events.TaskChanged{}).Throttle(time.Second),
		"stats": inertia.Defer(func(ctx context.Context) (events.ProjectStats, error) {
			return actions.GetProjectStats(ctx, projectID)
		}, "stats").LiveOn(projectChannel, events.ProjectStatsRefreshed{}),
		"activity": inertia.Optional(func(ctx context.Context) ([]models.ActivityEntry, error) {
			return projectActivities(ctx, projectID, 20)
		}).LiveOn(projectChannel, events.TaskChanged{}, events.ProjectChanged{}),
	})
}

func Edit(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Edit " + project.Name})

	return inertia.Render("Projects/Edit", inertia.Props{
		"project":    project,
		"has_secret": project.WebhookSecret != nil && project.WebhookSecret.Value != "",
		"colors":     models.AllowedProjectColors,
	})
}

func Update(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	if project.IsArchived() {
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before editing its settings."))
	}

	form, err := r.Validate[UpdateProjectForm]()
	if err != nil {
		return web.Fail(err)
	}

	updates := db.Values{
		"name":            form.Name,
		"description":     form.Description,
		"color":           form.Color,
		"webhook_url":     form.WebhookURL,
		"wait_for_checks": form.WaitForChecks,
	}

	if form.WebhookSecret != nil && *form.WebhookSecret != "" {
		updates["webhook_secret"] = new(crypt.NewEncrypted(*form.WebhookSecret))
	}

	if err := model.Update(r, &project, updates); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Project updated.")
	return web.RedirectRoute("projects.show", "project", &project)
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageProject(&project)); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, &project); err != nil {
		return web.Fail(err)
	}

	actions.ForgetProjectStats(r, project.ID)
	actions.ForgetDashboardStats(r, user.ID)
	inertia.Flash(r, "toast", "Project deleted.")
	return web.Redirect("/projects")
}

func projectActivities(ctx context.Context, projectID int64, limit int) ([]models.ActivityEntry, error) {
	taskIDs, err := db.Select[struct {
		ID int64 `db:"id"`
	}](ctx, "select id from tasks where project_id = ?", projectID)
	if err != nil {
		return nil, err
	}

	ids := make([]int64, 0, len(taskIDs))
	for _, row := range taskIDs {
		ids = append(ids, row.ID)
	}

	list, err := model.Query[models.Activity]().
		With("user", "subject").
		WhereGroup(func(sub *model.Builder[models.Activity]) *model.Builder[models.Activity] {
			sub = sub.WhereGroup(func(p *model.Builder[models.Activity]) *model.Builder[models.Activity] {
				return p.WhereEq("subject_type", "project").WhereEq("subject_id", projectID)
			})
			if len(ids) > 0 {
				sub = sub.OrWhereGroup(func(t *model.Builder[models.Activity]) *model.Builder[models.Activity] {
					return t.WhereEq("subject_type", "task").WhereIn("subject_id", ids)
				})
			}
			return sub
		}).
		OrderByDesc("id").
		Limit(limit).
		Get(ctx)
	if err != nil {
		return nil, err
	}

	return models.DescribeActivities(ctx, list), nil
}

func formatID(id int64) string {
	const digits = "0123456789"
	if id == 0 {
		return "0"
	}
	var buf [20]byte
	i := len(buf)
	for id > 0 {
		i--
		buf[i] = digits[id%10]
		id /= 10
	}
	return string(buf[i:])
}
