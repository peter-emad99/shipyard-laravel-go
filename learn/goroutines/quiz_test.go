package goroutines_test

import (
	"fmt"
	"sync"
)

func Example_waitForAll() {
	var (
		wg    sync.WaitGroup
		mu    sync.Mutex
		total int
	)
	for i := 1; i <= 100; i++ {
		wg.Go(func() {
			mu.Lock()
			total += i
			mu.Unlock()
		})
	}
	wg.Wait()
	fmt.Println(total)
	// Output:
	// 5050
}
