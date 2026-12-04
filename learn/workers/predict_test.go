package workers

import "fmt"

func Example_predict() {
	jobs := make(chan int)
	done := make(chan bool)

	go func() {
		for job := range jobs {
			fmt.Println("job", job)
		}
		done <- true
	}()

	for job := range 3 {
		jobs <- job
	}
	close(jobs)
	fmt.Println(<-done)
	// Output:
	// job 0
	// job 1
	// job 2
	// true
}
