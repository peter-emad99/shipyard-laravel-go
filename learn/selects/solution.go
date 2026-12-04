//go:build solution

package selects

import "context"

func Await(ctx context.Context, in <-chan string) (string, error) {
	select {
	case value := <-in:
		return value, nil
	case <-ctx.Done():
		return "", ctx.Err()
	}
}

func TryAcquire(slots chan struct{}) bool {
	select {
	case slots <- struct{}{}:
		return true
	default:
		return false
	}
}
