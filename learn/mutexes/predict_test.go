package mutexes

import (
	"fmt"
	"sync"
)

func Example_predict() {
	var mu sync.Mutex
	total := 0

	var wg sync.WaitGroup
	for range 100 {
		wg.Go(func() {
			mu.Lock()
			defer mu.Unlock()
			total++
		})
	}
	wg.Wait()

	fmt.Println(total, mu.TryLock())
	// Output:
	// 100 true
}
