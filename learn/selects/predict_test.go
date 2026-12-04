package selects

import "fmt"

func Example_predict() {
	ch := make(chan string, 1)

	for range 2 {
		select {
		case value := <-ch:
			fmt.Println("received", value)
		default:
			fmt.Println("nothing yet")
			ch <- "approved"
		}
	}
	// Output:
	// nothing yet
	// received approved
}
