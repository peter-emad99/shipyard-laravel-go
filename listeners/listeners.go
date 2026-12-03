package listeners

import (
	"context"
	"fmt"
	"log/slog"
	"strings"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/model"
	"go.laravel.com/notification"
	"go.laravel.com/queue"
	"go.laravel.com/urls"
	"go.laravel.com/workflow"

	"app/events"
	"app/jobs"
	"app/models"
	"app/notifications"
	"app/support"
	"app/workflows"
)

var All = []laravel.Listener{
	laravel.Listen(startOnboarding),
	laravel.Listen(recordTaskCreated),
	laravel.Listen(recordTaskUpdated),
	laravel.Listen(recordTaskDeleted),
	laravel.Listen(recordProjectUpdated),
	laravel.Listen(broadcastNewComment),
	laravel.Listen(broadcastDeletedComment),
	laravel.ListenQueued(notifyAssignee),
	laravel.ListenQueued(deliverCompletionWebhook),
	laravel.Listen(warnAboutSlowJobs),
	laravel.Listen(logFailedWorkflow),
}

func startOnboarding(ctx context.Context, evt model.Created[models.User]) error {
	return workflows.StartOnboarding(ctx, evt.Model.ID)
}

func recordTaskCreated(ctx context.Context, evt model.Created[models.Task]) error {
	task := evt.Model
	actorID := support.ActorID(ctx)
	actor := support.ActorName(ctx)

	_ = models.RecordTaskActivity(ctx, task.ID, actorID, fmt.Sprintf("created task %q", task.Title))
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "created",
		ActorID:   actorID,
		Actor:     actor,
		Summary:   fmt.Sprintf("created %q", task.Title),
	})

	_, err := queue.Dispatch(ctx, jobs.RefreshProjectStats{ProjectID: task.ProjectID})
	return err
}

func recordTaskUpdated(ctx context.Context, evt model.Updated[models.Task]) error {
	task := evt.Model
	actorID := support.ActorID(ctx)
	actor := support.ActorName(ctx)

	var parts []string
	if _, ok := evt.Changed("status"); ok {
		parts = append(parts, fmt.Sprintf("status -> %s", task.Status))
	}
	if _, ok := evt.Changed("priority"); ok {
		parts = append(parts, fmt.Sprintf("priority -> %s", task.Priority))
	}
	if _, ok := evt.Changed("assignee_id"); ok {
		parts = append(parts, "changed assignee")
	}
	if _, ok := evt.Changed("due_on"); ok {
		parts = append(parts, "updated due date")
	}
	if _, ok := evt.Changed("title"); ok {
		parts = append(parts, "renamed task")
	}
	if _, ok := evt.Changed("body"); ok {
		parts = append(parts, "updated description")
	}

	if len(parts) > 0 {
		_ = models.RecordTaskActivity(ctx, task.ID, actorID, strings.Join(parts, ", "))
	}

	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "updated",
		ActorID:   actorID,
		Actor:     actor,
		Summary:   fmt.Sprintf("updated %q", task.Title),
	})

	_, err := queue.Dispatch(ctx, jobs.RefreshProjectStats{ProjectID: task.ProjectID})
	return err
}

func recordTaskDeleted(ctx context.Context, evt model.Deleted[models.Task]) error {
	task := evt.Model
	actorID := support.ActorID(ctx)
	actor := support.ActorName(ctx)

	_ = models.RecordProjectActivity(ctx, task.ProjectID, actorID, fmt.Sprintf("deleted task %q", task.Title))
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskDeleted{
		TaskID:  task.ID,
		ActorID: actorID,
		Actor:   actor,
	})
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "deleted",
		ActorID:   actorID,
		Actor:     actor,
		Summary:   fmt.Sprintf("deleted %q", task.Title),
	})

	_, err := queue.Dispatch(ctx, jobs.RefreshProjectStats{ProjectID: task.ProjectID})
	return err
}

func recordProjectUpdated(ctx context.Context, evt model.Updated[models.Project]) error {
	project := evt.Model
	actorID := support.ActorID(ctx)
	actor := support.ActorName(ctx)

	desc := fmt.Sprintf("updated project %s", project.Name)
	if _, ok := evt.Changed("archived_at"); ok {
		if project.ArchivedAt != nil {
			desc = "archived project"
		} else {
			desc = "restored project from archive"
		}
	} else if _, ok := evt.Changed("name"); ok {
		desc = fmt.Sprintf("renamed project to %s", project.Name)
	}

	_ = models.RecordProjectActivity(ctx, project.ID, actorID, desc)

	return event.Dispatch(broadcast.ToOthers(ctx), events.ProjectChanged{
		ProjectID: project.ID,
		ActorID:   actorID,
		Actor:     actor,
		Summary:   desc,
	})
}

func broadcastNewComment(ctx context.Context, evt model.Created[models.Comment]) error {
	comment := evt.Model
	task, err := model.Find[models.Task](ctx, comment.TaskID)
	if err != nil {
		return nil
	}
	user, err := model.Find[models.User](ctx, comment.UserID)
	if err != nil {
		return nil
	}

	entry := comment.Entry(ctx, user)
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.CommentPosted{
		TaskID:  task.ID,
		Comment: entry,
	})
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "commented",
		ActorID:   &user.ID,
		Actor:     user.Name,
		Summary:   fmt.Sprintf("commented on %q", task.Title),
	})

	_, err = queue.Dispatch(ctx, jobs.RefreshProjectStats{ProjectID: task.ProjectID})
	return err
}

func broadcastDeletedComment(ctx context.Context, evt model.Deleted[models.Comment]) error {
	comment := evt.Model
	_ = event.Dispatch(broadcast.ToOthers(ctx), events.CommentDeleted{
		TaskID:    comment.TaskID,
		CommentID: comment.ID,
	})

	task, err := model.Find[models.Task](ctx, comment.TaskID)
	if err != nil {
		return nil
	}

	_ = event.Dispatch(broadcast.ToOthers(ctx), events.TaskChanged{
		ProjectID: task.ProjectID,
		TaskID:    task.ID,
		Action:    "uncommented",
		ActorID:   support.ActorID(ctx),
		Actor:     support.ActorName(ctx),
		Summary:   fmt.Sprintf("removed a comment on %q", task.Title),
	})

	_, err = queue.Dispatch(ctx, jobs.RefreshProjectStats{ProjectID: task.ProjectID})
	return err
}

type notifyAssigneeJob struct {
	Event events.TaskAssigned
}

func (notifyAssigneeJob) JobOptions() queue.Options {
	return queue.Options{
		Tries:   3,
		Backoff: []time.Duration{10 * time.Second},
	}
}

func (j notifyAssigneeJob) Handle(ctx context.Context) error {
	if j.Event.AssignedBy != nil && *j.Event.AssignedBy == j.Event.AssigneeID {
		return nil
	}

	task, err := model.Find[models.Task](ctx, j.Event.TaskID)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	project, err := model.Find[models.Project](ctx, task.ProjectID)
	if err != nil {
		return err
	}

	assignee, err := model.Find[models.User](ctx, j.Event.AssigneeID)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	assignerName := "A teammate"
	if j.Event.AssignedBy != nil {
		if assigner, err := model.Find[models.User](ctx, *j.Event.AssignedBy); err == nil {
			assignerName = assigner.Name
		}
	}

	return notification.Send(ctx, notifications.TaskAssignedNotice{
		TaskTitle:   task.Title,
		ProjectName: project.Name,
		AssignedBy:  assignerName,
		TaskURL:     urls.To(ctx, fmt.Sprintf("/tasks/%d", task.ID)),
	}, &assignee)
}

func notifyAssignee(evt events.TaskAssigned) notifyAssigneeJob {
	return notifyAssigneeJob{Event: evt}
}

type deliverCompletionWebhookJob struct {
	Event events.TaskCompleted
}

func (j deliverCompletionWebhookJob) Handle(ctx context.Context) error {
	task, err := model.Find[models.Task](ctx, j.Event.TaskID)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	project, err := model.Find[models.Project](ctx, task.ProjectID)
	if err != nil || project.WebhookURL == nil || *project.WebhookURL == "" {
		return nil
	}

	_, err = queue.Dispatch(ctx, jobs.DeliverWebhook{
		ProjectID: project.ID,
		Event:     "task.completed",
		Payload: map[string]any{
			"event":        "task.completed",
			"project_id":   project.ID,
			"project_slug": project.Slug,
			"task_id":      task.ID,
			"title":        task.Title,
			"completed_at": task.CompletedAt,
			"completed_by": j.Event.CompletedBy,
		},
	})
	return err
}

func deliverCompletionWebhook(evt events.TaskCompleted) deliverCompletionWebhookJob {
	return deliverCompletionWebhookJob{Event: evt}
}

func warnAboutSlowJobs(ctx context.Context, evt queue.JobProcessed) error {
	if evt.Duration > 5*time.Second {
		slog.WarnContext(ctx, "slow queued job", "job", evt.Job, "duration", evt.Duration)
	}
	return nil
}

func logFailedWorkflow(ctx context.Context, evt workflow.RunFailed) error {
	slog.ErrorContext(ctx, "workflow run failed", "workflow", evt.Workflow, "run_id", evt.RunID, "error", evt.Err)
	return nil
}
