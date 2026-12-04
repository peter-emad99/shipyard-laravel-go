//go:build solution

package workers

import (
	"context"
	"sync"
)

func Process(ctx context.Context, jobs []int, limit int, fn func(int)) error {
	slots := make(chan struct{}, limit)
	var wg sync.WaitGroup
	defer wg.Wait()

	for _, job := range jobs {
		if err := ctx.Err(); err != nil {
			return err
		}
		select {
		case slots <- struct{}{}:
		case <-ctx.Done():
			return ctx.Err()
		}

		wg.Go(func() {
			defer func() { <-slots }()
			fn(job)
		})
	}
	return nil
}
