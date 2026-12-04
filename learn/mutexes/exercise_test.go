package mutexes

import (
	"sync"
	"testing"
)

func TestHits(t *testing.T) {
	var hits Hits
	var wg sync.WaitGroup
	for range 200 {
		wg.Go(func() {
			hits.Add("/learn")
			hits.Get("/learn")
		})
	}
	wg.Wait()

	if got := hits.Get("/learn"); got != 200 {
		t.Errorf("Get() = %d, want 200", got)
	}
	if got := hits.Get("/other"); got != 0 {
		t.Errorf("Get(/other) = %d, want 0", got)
	}
}
