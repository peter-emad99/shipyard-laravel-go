package syntax

import "fmt"

func Example_predict() {
	a, b := 1, 2
	a, b = b, a+b

	const (
		Low = iota
		Medium
		High
	)

	fmt.Println(a, b)
	fmt.Println(Low, Medium, High)
	// Output:
	// 2 3
	// 0 1 2
}
