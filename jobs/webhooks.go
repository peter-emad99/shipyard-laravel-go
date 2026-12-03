package jobs

import (
	"context"
	"crypto/hmac"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"log/slog"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/httpclient"
	"go.laravel.com/model"
	"go.laravel.com/queue"
	"go.laravel.com/str"

	"app/models"
	"app/services"
)

type DeliverWebhook struct {
	ProjectID int64          `json:"project_id"`
	Event     string         `json:"event"`
	Payload   map[string]any `json:"payload"`
}

func (DeliverWebhook) JobOptions() queue.Options {
	return queue.Options{
		Queue:     "webhooks",
		RetryFor:  time.Hour,
		MaxErrors: 5,
		Backoff:   []time.Duration{10 * time.Second, time.Minute, 5 * time.Minute},
	}
}

func (j DeliverWebhook) Middleware() []queue.Middleware {
	return []queue.Middleware{
		webhookRateLimit(j.ProjectID),
	}
}

func (j DeliverWebhook) Handle(ctx context.Context) error {
	project, err := model.Find[models.Project](ctx, j.ProjectID)
	if err != nil {
		if db.IsNotFound(err) {
			return nil
		}
		return err
	}

	if project.WebhookURL == nil || *project.WebhookURL == "" {
		return nil
	}

	body, err := json.Marshal(j.Payload)
	if err != nil {
		return err
	}

	cfg := services.From(ctx).Webhooks
	req := httpclient.
		Header("User-Agent", cfg.UserAgent).
		Header("X-Shipyard-Event", j.Event).
		Header("X-Shipyard-Delivery", str.UUID()).
		Timeout(cfg.Timeout).
		EnsureSuccessful()

	if project.WebhookSecret != nil && project.WebhookSecret.Value != "" {
		mac := hmac.New(sha256.New, []byte(project.WebhookSecret.Value))
		mac.Write(body)
		sig := "sha256=" + hex.EncodeToString(mac.Sum(nil))
		req = req.Header("X-Shipyard-Signature", sig)
	}

	_, err = req.Body(body, "application/json").Post(ctx, *project.WebhookURL)
	if err != nil {
		return fmt.Errorf("delivering %s webhook for project %d: %w", j.Event, project.ID, err)
	}

	return nil
}

func (j DeliverWebhook) Failed(ctx context.Context, err error) error {
	slog.ErrorContext(ctx, "webhook delivery permanently failed", "project_id", j.ProjectID, "event", j.Event, "error", err)
	return nil
}
