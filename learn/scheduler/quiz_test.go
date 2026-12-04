package scheduler

import (
	"fmt"
	"sync"
)

func Example_parallelResults() {
	results := make([]int, 3)
	var wg sync.WaitGroup
	for i := range 3 {
		wg.Go(func() {
			results[i] = i * 10
		})
	}
	wg.Wait()
	fmt.Println(results)
	// Output:
	// [0 10 20]
}

func Example_bufferedDoesNotWait() {
	ch := make(chan string, 1)
	ch <- "queued" // room in the buffer: no receiver needed yet
	fmt.Println("sent without waiting")
	fmt.Println(<-ch)
	// Output:
	// sent without waiting
	// queued
}
