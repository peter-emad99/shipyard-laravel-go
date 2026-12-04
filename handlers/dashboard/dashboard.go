package dashboard

import (
	"context"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/config"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/feature"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/queue"
	"go.laravel.com/task"
	"go.laravel.com/tracing"
	"go.laravel.com/web"

	"app/actions"
	"app/features"
	"app/models"
)

type DashboardStats struct {
	Projects     int `json:"projects"`
	Open         int `json:"open"`
	Overdue      int `json:"overdue"`
	DoneThisWeek int `json:"done_this_week"`
}

type StatusCount struct {
	Status string `json:"status" db:"status"`
	Count  int    `json:"count" db:"count"`
}

type BusiestProject struct {
	ID        int64  `json:"id"`
	Name      string `json:"name"`
	Slug      string `json:"slug"`
	Color     string `json:"color"`
	OpenTasks int    `json:"open_tasks"`
}

type DashboardInsights struct {
	ByStatus []StatusCount    `json:"by_status"`
	Busiest  []BusiestProject `json:"busiest"`
}

type Pulse struct {
	ServerTime  string `json:"server_time"`
	PendingJobs *int64 `json:"pending_jobs"`
	RunningJobs *int64 `json:"running_jobs"`
}

type Tip struct {
	Title string `json:"title"`
	Body  string `json:"body"`
	Href  string `json:"href"`
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	userID := user.ID
	isAdmin := user.IsAdmin

	stats, err := cache.Flexible(r, actions.DashboardStatsCacheKey(userID), time.Minute, 10*time.Minute, func(ctx context.Context) (DashboardStats, error) {
		return computeStats(ctx, userID, isAdmin)
	})
	if err != nil {
		return web.Fail(err)
	}

	insightsEnabled, err := feature.For(user).Active(r, features.DashboardInsights)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Dashboard"})

	zone := viewerZone(r)
	props := inertia.Props{
		"stats": stats,
		"due_soon": inertia.Lazy(func(ctx context.Context) ([]models.Task, error) {
			return model.Query[models.Task]().
				With("project").
				WhereEq("assignee_id", userID).
				WhereNull("completed_at").
				OrderBy("due_on").
				OrderBy("id").
				Limit(6).
				Get(ctx)
		}),
		"activity": inertia.Defer(func(ctx context.Context) ([]models.ActivityEntry, error) {
			return dashboardActivities(ctx, userID, isAdmin, 15)
		}, "feed"),
		"pulse": inertia.Lazy(func(ctx context.Context) (Pulse, error) {
			pulse := Pulse{
				ServerTime: date.Now(ctx).In(zone).Format("15:04:05 MST"),
			}
			conn := config.From(ctx).Queue.Default
			if sizes, ok, err := queue.From(ctx).Sizes(ctx, conn, ""); err == nil && ok {
				pending := sizes.Pending + sizes.Delayed
				running := sizes.Reserved
				pulse.PendingJobs = &pending
				pulse.RunningJobs = &running
			}
			return pulse, nil
		}),
		"tips": inertia.Once([]Tip{
			{
				Title: "Toggle Learning Mode",
				Body:  "Flip on Learning Mode in the sidebar to reveal badges linking every UI panel to its Go handler, model, or Inertia feature.",
				Href:  "/learn",
			},
			{
				Title: "Try live updates in two windows",
				Body:  "Open the same project as Test User and Abigail to see Reverb presence avatars and BroadcastProps update in real time.",
				Href:  "/projects/website-relaunch",
			},
			{
				Title: "Kick off a durable workflow",
				Body:  "Move any task to Review to start the ReviewTask workflow with parallel steps, multi-reviewer inbox, and signed approval links.",
				Href:  "/tasks",
			},
			{
				Title: "Compare PHP vs Laravel for Go",
				Body:  "Read side-by-side snippets contrasting Laravel PHP idioms with Go's typed validation, value models, and explicit wiring.",
				Href:  "/compare",
			},
		}).For(24 * time.Hour),
	}

	if insightsEnabled {
		props["insights"] = inertia.Defer(func(ctx context.Context) (DashboardInsights, error) {
			return computeInsights(ctx, userID, isAdmin)
		}, "insights").Rescue()
	}

	return inertia.Render("Dashboard", props)
}

// viewerZone reads the time zone that app.tsx's HTTP interceptor adds to every
// Inertia request. A full page load doesn't go through that client, so it has
// no header and the pulse starts in UTC until the first poll.
func viewerZone(r *web.Request) *time.Location {
	name := r.Header.Get("X-Timezone")
	if name == "" || name == "Local" {
		return time.UTC
	}
	zone, err := time.LoadLocation(name)
	if err != nil {
		return time.UTC
	}

	return zone
}

func computeStats(ctx context.Context, userID int64, isAdmin bool) (DashboardStats, error) {
	ctx, span := tracing.Start(ctx, "dashboard.compute_stats", "user_id", userID)
	defer span.End()

	today := date.Today(ctx)
	weekAgo := date.Now(ctx).AddDate(0, 0, -7)

	var stats DashboardStats
	err := task.Run(ctx,
		func(ctx context.Context) error {
			q := model.Query[models.Project]().WhereNull("archived_at")
			if !isAdmin {
				q = q.WhereHas("members", func(m *model.Builder[models.User]) *model.Builder[models.User] {
					return m.WhereEq("users.id", userID)
				})
			}
			n, err := q.Count(ctx)
			stats.Projects = n
			return err
		},
		func(ctx context.Context) error {
			n, err := model.Query[models.Task]().
				WhereEq("assignee_id", userID).
				WhereNull("completed_at").
				Count(ctx)
			stats.Open = n
			return err
		},
		func(ctx context.Context) error {
			n, err := model.Query[models.Task]().
				WhereEq("assignee_id", userID).
				WhereNull("completed_at").
				WhereNotNull("due_on").
				Where("due_on", "<", today).
				Count(ctx)
			stats.Overdue = n
			return err
		},
		func(ctx context.Context) error {
			n, err := model.Query[models.Task]().
				WhereEq("assignee_id", userID).
				WhereNotNull("completed_at").
				Where("completed_at", ">=", weekAgo).
				Count(ctx)
			stats.DoneThisWeek = n
			return err
		},
	)

	return stats, err
}

func computeInsights(ctx context.Context, userID int64, isAdmin bool) (DashboardInsights, error) {
	ids, err := userActiveProjectIDs(ctx, userID, isAdmin)
	if err != nil {
		return DashboardInsights{}, err
	}
	if len(ids) == 0 {
		return DashboardInsights{ByStatus: []StatusCount{}, Busiest: []BusiestProject{}}, nil
	}

	rows, err := db.Select[StatusCount](ctx, `
		select status, count(*) as count
		from tasks
		where project_id in (?)
		group by status
	`, db.In(ids))
	if err != nil {
		return DashboardInsights{}, err
	}

	counts := make(map[string]int, len(rows))
	for _, row := range rows {
		counts[row.Status] = row.Count
	}
	byStatus := []StatusCount{
		{Status: string(models.StatusTodo), Count: counts[string(models.StatusTodo)]},
		{Status: string(models.StatusInProgress), Count: counts[string(models.StatusInProgress)]},
		{Status: string(models.StatusReview), Count: counts[string(models.StatusReview)]},
		{Status: string(models.StatusDone), Count: counts[string(models.StatusDone)]},
	}

	projects, err := model.Query[models.Project]().
		WhereIn("id", ids).
		WithCount("open_tasks").
		OrderByCountDesc("open_tasks").
		OrderBy("name").
		Limit(3).
		Get(ctx)
	if err != nil {
		return DashboardInsights{}, err
	}

	busiest := make([]BusiestProject, 0, len(projects))
	for _, p := range projects {
		open := 0
		if p.OpenTasksCount != nil {
			open = *p.OpenTasksCount
		}
		busiest = append(busiest, BusiestProject{
			ID:        p.ID,
			Name:      p.Name,
			Slug:      p.Slug,
			Color:     p.Color,
			OpenTasks: open,
		})
	}

	return DashboardInsights{
		ByStatus: byStatus,
		Busiest:  busiest,
	}, nil
}

func dashboardActivities(ctx context.Context, userID int64, isAdmin bool, limit int) ([]models.ActivityEntry, error) {
	projectIDs, err := userActiveProjectIDs(ctx, userID, isAdmin)
	if err != nil || len(projectIDs) == 0 {
		return []models.ActivityEntry{}, err
	}

	taskRows, err := db.Select[struct {
		ID int64 `db:"id"`
	}](ctx, "select id from tasks where project_id in (?)", db.In(projectIDs))
	if err != nil {
		return nil, err
	}

	taskIDs := make([]int64, 0, len(taskRows))
	for _, row := range taskRows {
		taskIDs = append(taskIDs, row.ID)
	}

	list, err := model.Query[models.Activity]().
		With("user", "subject").
		WhereGroup(func(sub *model.Builder[models.Activity]) *model.Builder[models.Activity] {
			sub = sub.WhereGroup(func(p *model.Builder[models.Activity]) *model.Builder[models.Activity] {
				return p.WhereEq("subject_type", "project").WhereIn("subject_id", projectIDs)
			})
			if len(taskIDs) > 0 {
				sub = sub.OrWhereGroup(func(t *model.Builder[models.Activity]) *model.Builder[models.Activity] {
					return t.WhereEq("subject_type", "task").WhereIn("subject_id", taskIDs)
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

func userActiveProjectIDs(ctx context.Context, userID int64, isAdmin bool) ([]int64, error) {
	type row struct {
		ID int64 `db:"id"`
	}
	var (
		rows []row
		err  error
	)
	if isAdmin {
		rows, err = db.Select[row](ctx, "select id from projects where archived_at is null")
	} else {
		rows, err = db.Select[row](ctx, `
			select p.id
			from projects p
			join project_user pu on pu.project_id = p.id
			where pu.user_id = ? and p.archived_at is null
		`, userID)
	}
	if err != nil {
		return nil, err
	}

	ids := make([]int64, 0, len(rows))
	for _, r := range rows {
		ids = append(ids, r.ID)
	}
	return ids, nil
}
