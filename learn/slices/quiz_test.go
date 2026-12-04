package slices_test

import "fmt"

func Example_sharedBacking() {
	ids := []int{1, 2, 3, 4}
	middle := ids[1:3]
	middle[0] = 20
	fmt.Println(ids, len(middle), cap(middle))
	// Output:
	// [1 20 3 4] 2 3
}

func Example_appendSharesRoom() {
	base := make([]int, 3, 4)
	a := append(base, 1)
	b := append(base, 2)
	fmt.Println(a[3], b[3])
	// Output:
	// 2 2
}

func Example_nilSlice() {
	var ids []int
	fmt.Println(ids == nil, len(ids))
	ids = append(ids, 7)
	fmt.Println(ids)
	// Output:
	// true 0
	// [7]
}
