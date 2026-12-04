package channels_test

import "fmt"

func Example_closedChannel() {
	results := make(chan int, 3)
	results <- 1
	results <- 2
	fmt.Println(len(results), cap(results))
	close(results)
	for r := range results {
		fmt.Println(r)
	}
	r, ok := <-results
	fmt.Println(r, ok)
	// Output:
	// 2 3
	// 1
	// 2
	// 0 false
}

func Example_producer() {
	squares := make(chan int)
	go func() {
		defer close(squares)
		for i := range 4 {
			squares <- i * i
		}
	}()
	total := 0
	for s := range squares {
		total += s
	}
	fmt.Println(total)
	// Output:
	// 14
}
