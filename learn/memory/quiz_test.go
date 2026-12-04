package memory

import "fmt"

func newCounter() *int {
	n := 0
	return &n
}

func Example_pointerOutlives() {
	a := newCounter()
	b := newCounter()
	*a++
	*a++
	*b++
	fmt.Println(*a, *b)
	// Output:
	// 2 1
}

func Example_preallocate() {
	grown := []int{}
	for i := range 5 {
		grown = append(grown, i)
	}
	sized := make([]int, 0, 5)
	for i := range 5 {
		sized = append(sized, i)
	}
	fmt.Println(len(grown) == len(sized), cap(sized))
	// Output:
	// true 5
}
