package mutexes_test

import (
	"fmt"
	"sync"
	"sync/atomic"
)

func Example_atomic() {
	var hits atomic.Int64
	var wg sync.WaitGroup
	for range 200 {
		wg.Go(func() { hits.Add(1) })
	}
	wg.Wait()
	fmt.Println(hits.Load())
	// Output:
	// 200
}

func Example_once() {
	var once sync.Once
	for i := range 3 {
		once.Do(func() { fmt.Println("loading config, call", i) })
	}
	// Output:
	// loading config, call 0
}
