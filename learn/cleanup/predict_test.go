package cleanup

import "fmt"

func Example_predict() {
	n := 1
	defer fmt.Println("first defer:", n)
	defer func() { fmt.Println("second defer:", n) }()

	n = 2
	fmt.Println("body:", n)
	// Output:
	// body: 2
	// second defer: 2
	// first defer: 1
}
