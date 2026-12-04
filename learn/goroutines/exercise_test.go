package goroutines

import (
	"fmt"
	"slices"
	"sync/atomic"
	"testing"
	"time"
)

func TestFetchAll(t *testing.T) {
	ids := []int{3, 1, 2}
	var started atomic.Int32
	allStarted := make(chan struct{})

	results := FetchAll(ids, func(id int) string {
		if int(started.Add(1)) == len(ids) {
			close(allStarted)
		}
		select {
		case <-allStarted:
		case <-time.After(time.Second):
			t.Errorf("fetch(%d) ran alone; the calls should overlap", id)
		}
		return fmt.Sprintf("task %d", id)
	})

	if want := []string{"task 3", "task 1", "task 2"}; !slices.Equal(results, want) {
		t.Errorf("FetchAll() = %v, want %v", results, want)
	}
}
