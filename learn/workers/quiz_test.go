package workers_test

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func Example_semaphore() {
	slots := make(chan struct{}, 2)
	var running, peak, done atomic.Int64
	var wg sync.WaitGroup
	for range 10 {
		wg.Go(func() {
			slots <- struct{}{}
			defer func() { <-slots }()
			now := running.Add(1)
			for {
				old := peak.Load()
				if now <= old || peak.CompareAndSwap(old, now) {
					break
				}
			}
			running.Add(-1)
			done.Add(1)
		})
	}
	wg.Wait()
	fmt.Println(peak.Load() <= 2, done.Load())
	// Output:
	// true 10
}

func Example_resultsByIndex() {
	jobs := []int{1, 2, 3, 4}
	results := make([]int, len(jobs))
	var wg sync.WaitGroup
	for i, n := range jobs {
		wg.Go(func() { results[i] = n * n })
	}
	wg.Wait()
	fmt.Println(results)
	// Output:
	// [1 4 9 16]
}
