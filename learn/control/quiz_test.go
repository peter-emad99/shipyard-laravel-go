package control_test

import "fmt"

func Example_rangeCopies() {
	estimates := []int{1, 2, 3}
	for _, e := range estimates {
		e *= 10
	}
	fmt.Println(estimates)
	// Output:
	// [1 2 3]
}

func Example_switchTrue() {
	open := 7
	switch {
	case open > 10:
		fmt.Println("overloaded")
	case open > 5:
		fmt.Println("busy")
	case open > 0:
		fmt.Println("fine")
	}
	// Output:
	// busy
}
