package goroutines

import (
	"fmt"
	"sync"
	"time"
)

func Example_predict() {
	results := make([]int, 3)

	var wg sync.WaitGroup
	for i := range 3 {
		wg.Go(func() {
			time.Sleep(time.Duration(3-i) * time.Millisecond)
			results[i] = i * 10
		})
	}
	wg.Wait()

	fmt.Println(results)
	// Output:
	// [0 10 20]
}
