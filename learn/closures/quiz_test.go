package closures_test

import "fmt"

func counter() func() int {
	n := 0
	return func() int {
		n++
		return n
	}
}

func Example_counters() {
	a := counter()
	b := counter()
	a()
	a()
	fmt.Println(a(), b())
	// Output:
	// 3 1
}

func wrap(name string, next func()) func() {
	return func() {
		fmt.Println(name, "before")
		next()
		fmt.Println(name, "after")
	}
}

func Example_middlewareOrder() {
	handler := wrap("auth", wrap("log", func() { fmt.Println("handler") }))
	handler()
	// Output:
	// auth before
	// log before
	// handler
	// log after
	// auth after
}
