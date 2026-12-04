package cleanup_test

import "fmt"

func Example_deferOrder() {
	func() {
		for i := range 3 {
			defer fmt.Println("closing", i)
		}
		fmt.Println("working")
	}()
	// Output:
	// working
	// closing 2
	// closing 1
	// closing 0
}

func Example_argumentsNow() {
	status := "open"
	defer fmt.Println("deferred sees", status)
	status = "done"
	fmt.Println("now", status)
	// Output:
	// now done
	// deferred sees open
}

func double() (n int) {
	defer func() { n *= 2 }()
	return 3
}

func Example_namedResult() {
	fmt.Println(double())
	// Output:
	// 6
}
