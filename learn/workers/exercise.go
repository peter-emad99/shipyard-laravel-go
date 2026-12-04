//go:build !solution

package workers

import "context"

// Process runs fn for every job with at most limit calls at the same time.
// It stops starting new jobs once ctx ends, waits for the running ones,
// and returns ctx.Err(), which is nil when everything ran.
func Process(ctx context.Context, jobs []int, limit int, fn func(int)) error {
	for _, job := range jobs {
		go fn(job)
	}
	return nil
}
