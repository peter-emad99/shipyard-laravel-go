package selects

import (
	"context"
	"errors"
	"testing"
	"time"
)

func TestAwaitValue(t *testing.T) {
	in := make(chan string, 1)
	in <- "approved"
	if got, err := Await(t.Context(), in); got != "approved" || err != nil {
		t.Errorf("Await() = %q, %v", got, err)
	}
}

func TestAwaitTimeout(t *testing.T) {
	ctx, cancel := context.WithTimeout(t.Context(), 10*time.Millisecond)
	defer cancel()

	if _, err := Await(ctx, make(chan string)); !errors.Is(err, context.DeadlineExceeded) {
		t.Errorf("err = %v, want context.DeadlineExceeded", err)
	}
}

func TestTryAcquire(t *testing.T) {
	slots := make(chan struct{}, 1)
	if !TryAcquire(slots) {
		t.Error("the first slot should be free")
	}
	if len(slots) != 1 {
		t.Errorf("%d slots taken, want 1", len(slots))
	}
	if len(slots) == 1 && TryAcquire(slots) {
		t.Error("there is no second slot")
	}
}
