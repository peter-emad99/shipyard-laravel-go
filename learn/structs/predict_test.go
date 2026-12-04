package structs

import "fmt"

type point struct{ X, Y int }

func Example_predict() {
	a := point{X: 1}
	b := a
	b.Y = 5

	fmt.Println(a, b)
	fmt.Println(a == b, a == point{1, 0})
	// Output:
	// {1 0} {1 5}
	// false true
}
