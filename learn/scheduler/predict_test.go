package scheduler

import "fmt"

func Example_predict() {
	ch := make(chan string)

	go func() {
		fmt.Println("worker: waiting")
		msg := <-ch
		fmt.Println("worker: got", msg)
		ch <- "done"
	}()

	ch <- "job"
	fmt.Println("main:", <-ch)
	// Output:
	// worker: waiting
	// worker: got job
	// main: done
}
