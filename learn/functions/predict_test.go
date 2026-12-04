package functions

import "fmt"

func addOne(n int) (result int, changed bool) {
	n++
	return n, true
}

func Example_predict() {
	n := 1
	result, _ := addOne(n)

	fmt.Println(n, result)
	// Output:
	// 1 2
}
