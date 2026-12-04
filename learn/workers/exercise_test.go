package workers

import (
	"context"
	"errors"
	"sync/atomic"
	"testing"
	"time"
)

func TestProcessRunsEverythingWithinTheLimit(t *testing.T) {
	var running, highest, finished atomic.Int32

	err := Process(t.Context(), make([]int, 12), 3, func(int) {
		now := running.Add(1)
		for old := highest.Load(); now > old && !highest.CompareAndSwap(old, now); old = highest.Load() {
		}
		time.Sleep(5 * time.Millisecond)
		running.Add(-1)
		finished.Add(1)
	})

	if err != nil {
		t.Errorf("err = %v", err)
	}
	if got := finished.Load(); got != 12 {
		t.Errorf("%d jobs had finished when Process returned, want 12", got)
	}
	if got := highest.Load(); got != 3 {
		t.Errorf("up to %d ran at once, want 3", got)
	}
}

func TestProcessStopsWhenCanceled(t *testing.T) {
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()
	var started atomic.Int32

	err := Process(ctx, make([]int, 50), 1, func(int) {
		started.Add(1)
		cancel()
	})

	if !errors.Is(err, context.Canceled) {
		t.Errorf("err = %v, want context.Canceled", err)
	}
	if got := started.Load(); got != 1 {
		t.Errorf("%d jobs started, want 1", got)
	}
}
