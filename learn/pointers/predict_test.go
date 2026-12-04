package pointers

import "fmt"

func Example_predict() {
	a := 1
	p := &a
	q := p
	b := *p

	*q = 10
	b++

	fmt.Println(a, *p, b)
	fmt.Println(p == q, p == &b)
	// Output:
	// 10 10 2
	// true false
}
