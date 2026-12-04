package slices

import "fmt"

func Example_predict() {
	a := []int{1, 2, 3, 4}
	b := a[:2]
	fmt.Println(len(b), cap(b))

	b = append(b, 99)
	fmt.Println(a)
	// Output:
	// 2 4
	// [1 2 99 4]
}
