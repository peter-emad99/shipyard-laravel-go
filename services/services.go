package services

import (
	"bytes"
	"context"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/config"
)

const eicarSignature = "EICAR-STANDARD-ANTIVIRUS-TEST-FILE"

type FileScanner interface {
	Scan(ctx context.Context, name string, data []byte) error
}

type SignatureScanner struct{}

type InfectedFileError struct{}

func (InfectedFileError) Error() string {
	return "The file didn't pass the virus scan."
}

func (SignatureScanner) Scan(_ context.Context, _ string, data []byte) error {
	if bytes.Contains(data, []byte(eicarSignature)) {
		return InfectedFileError{}
	}

	return nil
}

type WebhookConfig struct {
	Timeout   time.Duration
	UserAgent string
}

type Services struct {
	Scanner  FileScanner
	Webhooks WebhookConfig
}

func New(env *config.Env, _ *laravel.App) Services {
	timeout, err := time.ParseDuration(env.String("WEBHOOK_TIMEOUT", "5s"))
	if err != nil || timeout <= 0 {
		timeout = 5 * time.Second
	}

	return Services{
		Scanner: SignatureScanner{},
		Webhooks: WebhookConfig{
			Timeout:   timeout,
			UserAgent: env.String("WEBHOOK_USER_AGENT", "Shipyard-Webhooks/1.0"),
		},
	}
}

func From(ctx context.Context) *Services {
	return laravel.ServicesOf[*Services](ctx)
}
