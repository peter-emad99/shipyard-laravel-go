package control

import "fmt"

func Example_predict() {
	for i := range 3 {
		switch {
		case i == 0:
			fmt.Println(i, "first")
		case i >= 0:
			fmt.Println(i, "not negative")
		case i == 2:
			fmt.Println(i, "last")
		}
	}
	// Output:
	// 0 first
	// 1 not negative
	// 2 not negative
}
