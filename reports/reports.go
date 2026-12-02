package reports

import (
	"context"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/tracing"

	"app/models"
)

type ThroughputPoint struct {
	Day          string `json:"day" db:"day"`
	Completed    int    `json:"completed" db:"completed"`
	RunningTotal int    `json:"running_total" db:"running_total"`
}

type TrendPoint struct {
	Day       string `json:"day" db:"day"`
	OpenTasks int    `json:"open_tasks" db:"open_tasks"`
	DoneTasks int    `json:"done_tasks" db:"done_tasks"`
}

type WorkloadPoint struct {
	Day string `json:"day" db:"day"`
	Due int    `json:"due" db:"due"`
}

type LeaderboardEntry struct {
	UserID    int64  `json:"user_id" db:"user_id"`
	Name      string `json:"name" db:"name"`
	Completed int    `json:"completed" db:"completed"`
	Open      int    `json:"open" db:"open"`
	Position  int    `json:"position" db:"position"`
}

type AttentionItem struct {
	TaskID      int64  `json:"task_id" db:"task_id"`
	Title       string `json:"title" db:"title"`
	Priority    string `json:"priority" db:"priority"`
	ProjectName string `json:"project_name" db:"project_name"`
	ProjectSlug string `json:"project_slug" db:"project_slug"`
	Reason      string `json:"reason" db:"reason"`
	DueOn       string `json:"due_on" db:"due_on"`
}

type LatestProjectActivity struct {
	ProjectID   int64   `json:"project_id" db:"project_id"`
	ProjectName string  `json:"project_name" db:"project_name"`
	ProjectSlug string  `json:"project_slug" db:"project_slug"`
	Color       string  `json:"color" db:"color"`
	Description *string `json:"description" db:"description"`
	ActorName   *string `json:"actor_name" db:"actor_name"`
	HappenedAt  *string `json:"happened_at" db:"happened_at"`
}

func activeProjectIDs(ctx context.Context, user *models.User) ([]int64, error) {
	type row struct {
		ID int64 `db:"id"`
	}

	var (
		rows []row
		err  error
	)
	if user.IsAdmin {
		rows, err = db.Select[row](ctx, "select id from projects where archived_at is null")
	} else {
		rows, err = db.Select[row](ctx, `
			select p.id
			from projects p
			join project_user pu on pu.project_id = p.id
			where pu.user_id = ? and p.archived_at is null
		`, user.ID)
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

func DailyThroughput(ctx context.Context, user *models.User) ([]ThroughputPoint, error) {
	ctx, span := tracing.Start(ctx, "reports.daily_throughput")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil {
		return nil, err
	}

	today := date.Today(ctx)
	start := today.AddDays(-13)
	if len(ids) == 0 {
		return zeroFillThroughput(start, 14, nil), nil
	}

	raw, err := db.Select[ThroughputPoint](ctx, `
		with daily as (
			select substr(completed_at, 1, 10) as day, count(*) as completed
			from tasks
			where project_id in (?)
			  and completed_at is not null
			  and substr(completed_at, 1, 10) >= ?
			group by substr(completed_at, 1, 10)
		)
		select day,
		       completed,
		       sum(completed) over (order by day) as running_total
		from daily
		order by day asc
	`, db.In(ids), start.String())
	if err != nil {
		return nil, err
	}

	byDay := make(map[string]int, len(raw))
	for _, r := range raw {
		byDay[r.Day] = r.Completed
	}
	return zeroFillThroughput(start, 14, byDay), nil
}

func zeroFillThroughput(start date.Date, days int, byDay map[string]int) []ThroughputPoint {
	out := make([]ThroughputPoint, 0, days)
	running := 0
	for i := range days {
		d := start.AddDays(i).String()
		c := byDay[d]
		running += c
		out = append(out, ThroughputPoint{
			Day:          d,
			Completed:    c,
			RunningTotal: running,
		})
	}
	return out
}

func Trend(ctx context.Context, user *models.User) ([]TrendPoint, error) {
	ctx, span := tracing.Start(ctx, "reports.trend")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil || len(ids) == 0 {
		return []TrendPoint{}, err
	}

	since := date.Today(ctx).AddDays(-29).String()
	return db.Select[TrendPoint](ctx, `
		select substr(day, 1, 10) as day,
		       sum(open_tasks) as open_tasks,
		       sum(done_tasks) as done_tasks
		from project_snapshots
		where project_id in (?)
		  and substr(day, 1, 10) >= ?
		group by substr(day, 1, 10)
		order by day asc
	`, db.In(ids), since)
}

func Workload(ctx context.Context, user *models.User) ([]WorkloadPoint, error) {
	ctx, span := tracing.Start(ctx, "reports.workload")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil {
		return nil, err
	}

	today := date.Today(ctx)
	if len(ids) == 0 {
		out := make([]WorkloadPoint, 0, 14)
		for i := range 14 {
			out = append(out, WorkloadPoint{Day: today.AddDays(i).String(), Due: 0})
		}
		return out, nil
	}

	return db.Select[WorkloadPoint](ctx, `
		with recursive days(n, day) as (
			select 0, date(?)
			union all
			select n + 1, date(day, '+1 day')
			from days
			where n < 13
		),
		due_tasks as (
			select substr(due_on, 1, 10) as day, count(*) as due
			from tasks
			where project_id in (?)
			  and completed_at is null
			  and due_on is not null
			group by substr(due_on, 1, 10)
		)
		select days.day as day, coalesce(due_tasks.due, 0) as due
		from days
		left join due_tasks on due_tasks.day = days.day
		order by days.day asc
	`, today.String(), db.In(ids))
}

func Leaderboard(ctx context.Context, user *models.User) ([]LeaderboardEntry, error) {
	ctx, span := tracing.Start(ctx, "reports.leaderboard")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil || len(ids) == 0 {
		return []LeaderboardEntry{}, err
	}

	since := date.Now(ctx).AddDate(0, 0, -30)
	return db.Select[LeaderboardEntry](ctx, `
		with stats as (
			select u.id as user_id,
			       u.name as name,
			       sum(case when t.completed_at is not null and t.completed_at >= ? then 1 else 0 end) as completed,
			       sum(case when t.completed_at is null then 1 else 0 end) as open
			from users u
			join tasks t on t.assignee_id = u.id
			where t.project_id in (?)
			group by u.id, u.name
			having completed > 0
		)
		select user_id,
		       name,
		       completed,
		       open,
		       rank() over (order by completed desc, open asc) as position
		from stats
		order by position asc, name asc
		limit 5
	`, since, db.In(ids))
}

func NeedsAttention(ctx context.Context, user *models.User) ([]AttentionItem, error) {
	ctx, span := tracing.Start(ctx, "reports.needs_attention")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil || len(ids) == 0 {
		return []AttentionItem{}, err
	}

	today := date.Today(ctx).String()
	staleCutoff := date.Now(ctx).Add(-7 * 24 * time.Hour)

	return db.Select[AttentionItem](ctx, `
		select t.id as task_id,
		       t.title as title,
		       t.priority as priority,
		       p.name as project_name,
		       p.slug as project_slug,
		       'overdue' as reason,
		       coalesce(substr(t.due_on, 1, 10), '') as due_on
		from tasks t
		join projects p on p.id = t.project_id
		where t.project_id in (?)
		  and t.completed_at is null
		  and t.due_on is not null
		  and substr(t.due_on, 1, 10) < ?

		union all

		select t.id as task_id,
		       t.title as title,
		       t.priority as priority,
		       p.name as project_name,
		       p.slug as project_slug,
		       'stale' as reason,
		       coalesce(substr(t.due_on, 1, 10), '') as due_on
		from tasks t
		join projects p on p.id = t.project_id
		where t.project_id in (?)
		  and t.completed_at is null
		  and t.status = 'in_progress'
		  and t.updated_at < ?
		  and (t.due_on is null or substr(t.due_on, 1, 10) >= ?)

		limit 8
	`, db.In(ids), today, db.In(ids), staleCutoff, today)
}

func LatestActivity(ctx context.Context, user *models.User) ([]LatestProjectActivity, error) {
	ctx, span := tracing.Start(ctx, "reports.latest_activity")
	defer span.End()

	ids, err := activeProjectIDs(ctx, user)
	if err != nil || len(ids) == 0 {
		return []LatestProjectActivity{}, err
	}

	return db.Select[LatestProjectActivity](ctx, `
		with project_events as (
			select subject_id as project_id, id as activity_id
			from activities
			where subject_type = 'project' and subject_id in (?)
			union all
			select t.project_id as project_id, a.id as activity_id
			from activities a
			join tasks t on t.id = a.subject_id
			where a.subject_type = 'task' and t.project_id in (?)
		),
		latest as (
			select project_id, max(activity_id) as activity_id
			from project_events
			group by project_id
		)
		select p.id as project_id,
		       p.name as project_name,
		       p.slug as project_slug,
		       p.color as color,
		       a.description as description,
		       u.name as actor_name,
		       a.created_at as happened_at
		from projects p
		left join latest l on l.project_id = p.id
		left join activities a on a.id = l.activity_id
		left join users u on u.id = a.user_id
		where p.id in (?)
		order by coalesce(l.activity_id, 0) desc, p.name asc
		limit 8
	`, db.In(ids), db.In(ids), db.In(ids))
}
