package jobs

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/queue"
	"go.laravel.com/rate"
)

func withoutOverlapping(key string) queue.Middleware {
	return func(ctx context.Context, next func(context.Context) error) error {
		lock := cache.Lock(ctx, "joblock:"+key, 2*time.Minute)
		acquired, err := lock.Acquire(ctx)
		if err != nil {
			return err
		}
		if !acquired {
			return queue.Release(5 * time.Second)
		}
		defer func() { _, _ = lock.Release(ctx) }()

		return next(ctx)
	}
}

func webhookRateLimit(projectID int64) queue.Middleware {
	return func(ctx context.Context, next func(context.Context) error) error {
		key := fmt.Sprintf("webhooks:%d", projectID)
		if _, err := rate.Attempt(ctx, key, rate.PerSecond(5)); err != nil {
			return err
		}

		return next(ctx)
	}
}
