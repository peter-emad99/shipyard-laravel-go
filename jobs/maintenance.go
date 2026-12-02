package jobs

import (
	"context"
	"log/slog"
	"strconv"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/model"
	"go.laravel.com/notification"
	"go.laravel.com/queue"
	"go.laravel.com/urls"

	"app/actions"
	"app/events"
	"app/models"
	"app/notifications"
)

type RefreshProjectStats struct {
	ProjectID int64 `json:"project_id"`
}

func (RefreshProjectStats) JobOptions() queue.Options {
	return queue.Options{
		DebounceFor: 5 * time.Second,
		MaxWait:     30 * time.Second,
	}
}

func (j RefreshProjectStats) DebounceID() string {
	return strconv.FormatInt(j.ProjectID, 10)
}

func (j RefreshProjectStats) Handle(ctx context.Context) error {
	stats, err := actions.ComputeProjectStats(ctx, j.ProjectID)
	if err != nil {
		return err
	}

	if err := cache.Put(ctx, actions.ProjectStatsCacheKey(j.ProjectID), stats, 10*time.Minute); err != nil {
		return err
	}

	return event.Dispatch(ctx, events.ProjectStatsRefreshed{
		ProjectID: j.ProjectID,
		Stats:     stats,
	})
}

type SendDueReminders struct{}

func (SendDueReminders) Handle(ctx context.Context) error {
	tomorrow := date.Today(ctx).AddDays(1)
	rows, err := db.Select[struct {
		AssigneeID int64 `db:"assignee_id"`
	}](ctx, `
		select distinct assignee_id
		from tasks
		where completed_at is null
		  and assignee_id is not null
		  and due_on = ?
	`, tomorrow)
	if err != nil {
		return err
	}

	if len(rows) == 0 {
		return nil
	}

	batchJobs := make([]any, 0, len(rows))
	for _, r := range rows {
		batchJobs = append(batchJobs, RemindAssignee{UserID: r.AssigneeID, Day: tomorrow.String()})
	}

	_, err = queue.NewBatch(batchJobs...).
		Name("Due reminders").
		AllowFailures().
		Finally(DueRemindersFinished{}).
		Dispatch(ctx)
	return err
}

type RemindAssignee struct {
	UserID int64  `json:"user_id"`
	Day    string `json:"day"`
}

func (RemindAssignee) JobOptions() queue.Options {
	return queue.Options{Tries: 3}
}

func (j RemindAssignee) Handle(ctx context.Context) error {
	user, err := model.Find[models.User](ctx, j.UserID)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	day, err := date.Parse(j.Day)
	if err != nil {
		return err
	}

	tasks, err := model.Query[models.Task]().
		WhereEq("assignee_id", user.ID).
		WhereNull("completed_at").
		WhereEq("due_on", day).
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return err
	}
	if len(tasks) == 0 {
		return nil
	}

	return notification.Send(ctx, notifications.DueSoonNotice{
		Tasks:    tasks,
		TasksURL: urls.To(ctx, "/tasks"),
	}, &user)
}

type DueRemindersFinished struct{}

func (DueRemindersFinished) Finally(ctx context.Context, batch *queue.Batch) error {
	slog.InfoContext(ctx, "due reminders batch finished",
		"total", batch.TotalJobs,
		"failed", batch.FailedJobs,
	)
	return nil
}

type SnapshotProjects struct{}

func (SnapshotProjects) JobOptions() queue.Options {
	return queue.Options{Tries: 3}
}

func (SnapshotProjects) Handle(ctx context.Context) error {
	today := date.Today(ctx)

	type row struct {
		ProjectID int64 `db:"project_id"`
		OpenTasks int64 `db:"open_tasks"`
		DoneTasks int64 `db:"done_tasks"`
	}

	rows, err := db.Select[row](ctx, `
		select p.id as project_id,
		       coalesce(sum(case when t.completed_at is null and t.id is not null then 1 else 0 end), 0) as open_tasks,
		       coalesce(sum(case when t.completed_at is not null then 1 else 0 end), 0) as done_tasks
		from projects p
		left join tasks t on t.project_id = p.id
		where p.archived_at is null
		group by p.id
	`)
	if err != nil {
		return err
	}

	const chunkSize = 500
	for start := 0; start < len(rows); start += chunkSize {
		end := min(start+chunkSize, len(rows))
		values := make([]db.Values, 0, end-start)
		for _, r := range rows[start:end] {
			values = append(values, db.Values{
				"project_id": r.ProjectID,
				"day":        today,
				"open_tasks": r.OpenTasks,
				"done_tasks": r.DoneTasks,
			})
		}

		if _, err := db.Table("project_snapshots").Upsert(
			ctx,
			values,
			[]string{"project_id", "day"},
			[]string{"open_tasks", "done_tasks"},
		); err != nil {
			return err
		}
	}

	return nil
}
