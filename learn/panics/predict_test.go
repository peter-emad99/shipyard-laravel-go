package panics

import "fmt"

func risky() {
	defer fmt.Println("cleanup")
	var counts map[string]int
	counts["todo"]++
	fmt.Println("after")
}

func Example_predict() {
	defer func() { fmt.Println("recovered:", recover() != nil) }()
	risky()
	fmt.Println("done")
	// Output:
	// cleanup
	// recovered: true
}
