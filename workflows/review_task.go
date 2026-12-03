package workflows

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"time"

	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/httpclient"
	"go.laravel.com/model"
	"go.laravel.com/notification"
	"go.laravel.com/str"
	"go.laravel.com/urls"
	"go.laravel.com/workflow"

	"app/models"
	"app/notifications"
	"app/services"
	"app/support"
)

type ReviewDecision struct {
	Approved   bool   `json:"approved"`
	ReviewerID int64  `json:"reviewer_id"`
	Note       string `json:"note"`
}

func ReviewDecisionToken(taskID int64) workflow.Token[ReviewDecision] {
	return workflow.Token[ReviewDecision](fmt.Sprintf("tasks.%d.review", taskID))
}

func ReviewChecksToken(taskID int64) workflow.Token[map[string]any] {
	return workflow.Token[map[string]any](fmt.Sprintf("tasks.%d.checks", taskID))
}

type ReviewTask struct {
	TaskID int64 `json:"task_id"`
}

func (ReviewTask) WorkflowName() string {
	return "tasks.review"
}

func (w ReviewTask) Handle(run *workflow.Run) error {
	projectTask := run.Go("load project", func(ctx context.Context) (models.Project, error) {
		task, err := model.Find[models.Task](ctx, w.TaskID)
		if err != nil {
			return models.Project{}, err
		}
		return model.Find[models.Project](ctx, task.ProjectID)
	})

	reviewersTask := run.Go("load reviewers", func(ctx context.Context) ([]models.User, error) {
		task, err := model.Find[models.Task](ctx, w.TaskID)
		if err != nil {
			return nil, err
		}
		project, err := model.Find[models.Project](ctx, task.ProjectID)
		if err != nil {
			return nil, err
		}
		return task.Reviewers(ctx, &project)
	})

	project, err := projectTask.Wait()
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	reviewers, err := reviewersTask.Wait()
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	if project.WaitForChecks && project.WebhookURL != nil && *project.WebhookURL != "" {
		checksTok := ReviewChecksToken(w.TaskID)
		if err := run.Do("request external checks", func(ctx context.Context) error {
			callbackURL, err := workflow.WebhookURL(ctx, checksTok)
			if err != nil {
				return err
			}

			payload := map[string]any{
				"task_id":      w.TaskID,
				"project_id":   project.ID,
				"callback_url": callbackURL,
			}
			body, err := json.Marshal(payload)
			if err != nil {
				return err
			}

			cfg := services.From(ctx).Webhooks
			req := httpclient.
				Header("User-Agent", cfg.UserAgent).
				Header("X-Shipyard-Event", "review.checks").
				Header("X-Shipyard-Delivery", str.UUID()).
				Timeout(cfg.Timeout).
				EnsureSuccessful()

			if project.WebhookSecret != nil && project.WebhookSecret.Value != "" {
				mac := hmac.New(sha256.New, []byte(project.WebhookSecret.Value))
				mac.Write(body)
				req = req.Header("X-Shipyard-Signature", "sha256="+hex.EncodeToString(mac.Sum(nil)))
			}

			_, err = req.Body(body, "application/json").Post(ctx, *project.WebhookURL)
			return err
		}); err != nil {
			return err
		}

		res, arrived, err := run.WaitWithin(checksTok, time.Hour)
		if err != nil {
			return err
		}
		if arrived {
			if passed, ok := res["passed"].(bool); ok && !passed {
				return run.Do("mark checks failed", func(ctx context.Context) error {
					ctx = support.WithActor(ctx, project.OwnerID)
					task, err := model.Find[models.Task](ctx, w.TaskID)
					if err != nil {
						return nil
					}
					if err := model.Update(ctx, &task, db.Values{"status": models.StatusInProgress}); err != nil {
						return err
					}
					c := models.Comment{
						TaskID: task.ID,
						UserID: project.OwnerID,
						Body:   "Changes requested: the project's automated checks failed.",
					}
					return model.Create(ctx, &c)
				})
			}
		}
	}

	needed := min(max(len(reviewers), 1), 2)
	decisionTok := ReviewDecisionToken(w.TaskID)

	if err := run.Do("notify reviewers", func(ctx context.Context) error {
		task, err := model.Find[models.Task](ctx, w.TaskID)
		if err != nil {
			return nil
		}
		taskURL := urls.To(ctx, fmt.Sprintf("/tasks/%d", task.ID))

		for _, reviewer := range reviewers {
			approveURL, err := workflow.ResumeURL(
				ctx,
				decisionTok,
				ReviewDecision{Approved: true, ReviewerID: reviewer.ID},
				workflow.Expires(72*time.Hour),
				workflow.Through("tasks.approvals.show", "task", task.ID, "reviewer", reviewer.ID),
			)
			if err != nil {
				return err
			}

			_ = notification.Send(ctx, notifications.ReviewRequestedNotice{
				TaskTitle:   task.Title,
				ProjectName: project.Name,
				TaskURL:     taskURL,
				ApproveURL:  approveURL,
			}, &reviewer)
		}
		return nil
	}); err != nil {
		return err
	}

	inbox := run.Inbox(decisionTok)
	approvers := map[int64]bool{}

	var lastReviewerID int64

	for len(approvers) < needed {
		decision, arrived, err := inbox.NextWithin(72 * time.Hour)
		if err != nil {
			return err
		}
		if !arrived {
			return run.Do("notify timeout", func(ctx context.Context) error {
				task, err := model.Find[models.Task](ctx, w.TaskID)
				if err != nil || task.AssigneeID == nil {
					return nil
				}
				assignee, err := model.Find[models.User](ctx, *task.AssigneeID)
				if err != nil {
					return nil
				}
				return notification.Send(ctx, notifications.InboxNotice{
					Title: "Review timed out",
					Body:  fmt.Sprintf("Review for %q timed out after 3 days.", task.Title),
					URL:   fmt.Sprintf("/tasks/%d", task.ID),
				}, &assignee)
			})
		}

		if !decision.Approved {
			return run.Do("apply changes requested", func(ctx context.Context) error {
				ctx = support.WithActor(ctx, decision.ReviewerID)
				task, err := model.Find[models.Task](ctx, w.TaskID)
				if err != nil {
					return nil
				}
				if err := model.Update(ctx, &task, db.Values{"status": models.StatusInProgress}); err != nil {
					return err
				}
				note := decision.Note
				if note == "" {
					note = "Please revisit and address review feedback."
				}
				comment := models.Comment{
					TaskID: task.ID,
					UserID: decision.ReviewerID,
					Body:   fmt.Sprintf("Changes requested: %s", note),
				}
				return model.Create(ctx, &comment)
			})
		}

		if approvers[decision.ReviewerID] {
			continue
		}
		approvers[decision.ReviewerID] = true
		lastReviewerID = decision.ReviewerID
		count := len(approvers)

		if err := run.Do(fmt.Sprintf("record approval %d", count), func(ctx context.Context) error {
			ctx = support.WithActor(ctx, decision.ReviewerID)
			comment := models.Comment{
				TaskID: w.TaskID,
				UserID: decision.ReviewerID,
				Body:   fmt.Sprintf("Approved (%d of %d).", count, needed),
			}
			return model.Create(ctx, &comment)
		}); err != nil {
			return err
		}
	}

	return run.Do("complete approved task", func(ctx context.Context) error {
		if lastReviewerID > 0 {
			ctx = support.WithActor(ctx, lastReviewerID)
		}
		task, err := model.Find[models.Task](ctx, w.TaskID)
		if err != nil {
			return nil
		}
		now := date.Now(ctx)
		return model.Update(ctx, &task, db.Values{
			"status":       models.StatusDone,
			"completed_at": now,
		})
	})
}
