package jobs

import (
	"bytes"
	"context"
	"encoding/csv"
	"fmt"
	"strconv"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/notification"
	"go.laravel.com/queue"
	"go.laravel.com/storage"

	"app/mails"
	"app/models"
	"app/notifications"
)

type ExportProgress struct {
	State   string `json:"state"`
	Percent int    `json:"percent,omitzero"`
	Error   string `json:"error,omitzero"`
}

func ExportProgressKey(projectID, userID int64) string {
	return fmt.Sprintf("exports:%d:%d:progress", projectID, userID)
}

func SetExportProgress(ctx context.Context, projectID, userID int64, p ExportProgress) error {
	return cache.Put(ctx, ExportProgressKey(projectID, userID), p, 10*time.Minute)
}

func ExportFilePath(projectID, userID int64) string {
	return fmt.Sprintf("exports/project-%d-user-%d.csv", projectID, userID)
}

type WriteExport struct {
	ProjectID int64 `json:"project_id"`
	UserID    int64 `json:"user_id"`
}

func (WriteExport) JobOptions() queue.Options {
	return queue.Options{
		Queue:     "exports",
		RetryFor:  10 * time.Minute,
		MaxErrors: 3,
		Backoff:   []time.Duration{5 * time.Second},
		Timeout:   2 * time.Minute,
	}
}

func (j WriteExport) Middleware() []queue.Middleware {
	return []queue.Middleware{
		withoutOverlapping(fmt.Sprintf("exports:%d", j.ProjectID)),
	}
}

func (j WriteExport) Handle(ctx context.Context) error {
	total, err := model.Query[models.Task]().WhereEq("project_id", j.ProjectID).Count(ctx)
	if err != nil {
		return err
	}

	_ = SetExportProgress(ctx, j.ProjectID, j.UserID, ExportProgress{State: "writing", Percent: 0})

	var buf bytes.Buffer
	w := csv.NewWriter(&buf)
	if err := w.Write([]string{"id", "title", "status", "priority", "assignee", "due_on", "completed_at"}); err != nil {
		return err
	}

	written := 0
	for task, err := range model.Query[models.Task]().
		WhereEq("project_id", j.ProjectID).
		With("assignee").
		OrderBy("id").
		LazyByID(ctx, 500) {
		if err != nil {
			return err
		}

		assigneeName := ""
		if task.Assignee != nil {
			assigneeName = task.Assignee.Name
		}
		due := ""
		if task.DueOn != nil {
			due = task.DueOn.String()
		}
		completed := ""
		if task.CompletedAt != nil {
			completed = task.CompletedAt.UTC().Format(time.RFC3339)
		}

		if err := w.Write([]string{
			strconv.FormatInt(task.ID, 10),
			task.Title,
			string(task.Status),
			string(task.Priority),
			assigneeName,
			due,
			completed,
		}); err != nil {
			return err
		}

		written++
		if written%100 == 0 && total > 0 {
			pct := min((written*100)/total, 99)
			_ = SetExportProgress(ctx, j.ProjectID, j.UserID, ExportProgress{State: "writing", Percent: pct})
		}
	}

	w.Flush()
	if err := w.Error(); err != nil {
		return err
	}

	if err := storage.Put(ctx, ExportFilePath(j.ProjectID, j.UserID), buf.Bytes()); err != nil {
		return err
	}

	return SetExportProgress(ctx, j.ProjectID, j.UserID, ExportProgress{State: "emailing", Percent: 100})
}

type EmailExport struct {
	ProjectID int64 `json:"project_id"`
	UserID    int64 `json:"user_id"`
}

func (EmailExport) JobOptions() queue.Options {
	return queue.Options{
		Queue:   "exports",
		Tries:   3,
		Backoff: []time.Duration{5 * time.Second, 30 * time.Second},
	}
}

func (j EmailExport) Handle(ctx context.Context) error {
	project, err := model.Find[models.Project](ctx, j.ProjectID)
	if err != nil {
		return err
	}
	user, err := model.Find[models.User](ctx, j.UserID)
	if err != nil {
		return err
	}
	count, err := model.Query[models.Task]().WhereEq("project_id", j.ProjectID).Count(ctx)
	if err != nil {
		return err
	}

	err = mail.To(user.MailAddress()).Send(ctx, mails.ExportReady{
		ProjectName: project.Name,
		ProjectSlug: project.Slug,
		RowCount:    count,
		FilePath:    ExportFilePath(j.ProjectID, j.UserID),
	})
	if err != nil {
		return err
	}

	_ = notification.Send(ctx, notifications.InboxNotice{
		Title: fmt.Sprintf("CSV export ready: %s", project.Name),
		Body:  fmt.Sprintf("Your export of %d task(s) has been emailed to %s.", count, user.Email),
		URL:   "/projects/" + project.Slug,
	}, &user)

	return SetExportProgress(ctx, j.ProjectID, j.UserID, ExportProgress{State: "done", Percent: 100})
}

type ExportFailed struct {
	ProjectID int64 `json:"project_id"`
	UserID    int64 `json:"user_id"`
}

func (c ExportFailed) Catch(ctx context.Context, err error) error {
	_ = SetExportProgress(ctx, c.ProjectID, c.UserID, ExportProgress{
		State: "failed",
		Error: err.Error(),
	})

	user, findErr := model.Find[models.User](ctx, c.UserID)
	if findErr != nil {
		return nil
	}

	_ = notification.Send(ctx, notifications.InboxNotice{
		Title: "CSV export failed",
		Body:  fmt.Sprintf("Could not finish your project export: %s", err.Error()),
	}, &user)
	return nil
}
