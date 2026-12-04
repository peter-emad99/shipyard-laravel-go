//go:build !solution

package selects

import "context"

// Await returns the first value from in, or ctx.Err() if ctx ends first.
func Await(ctx context.Context, in <-chan string) (string, error) {
	return "", nil
}

// TryAcquire takes a slot by sending to slots.
// It returns false straight away when every slot is taken.
func TryAcquire(slots chan struct{}) bool {
	return false
}
