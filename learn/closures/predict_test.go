package closures

import "fmt"

func Example_predict() {
	var fns []func()
	total := 0
	for i := range 3 {
		fns = append(fns, func() {
			total += i
			fmt.Println(i, total)
		})
	}
	for _, fn := range fns {
		fn()
	}
	// Output:
	// 0 0
	// 1 1
	// 2 3
}
