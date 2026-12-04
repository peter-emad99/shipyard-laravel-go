package generics

import "fmt"

func first[T any](items []T) (T, bool) {
	if len(items) == 0 {
		var zero T
		return zero, false
	}
	return items[0], true
}

func Example_predict() {
	fmt.Println(first([]string{"Ada"}))
	fmt.Println(first([]int{}))
	// Output:
	// Ada true
	// 0 false
}
