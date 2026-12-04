package syntax

import "fmt"

func Example_labels() {
outer:
	for i := range 3 {
		for j := range 3 {
			if j == 1 {
				continue outer
			}
			if i == 2 {
				break outer
			}
			fmt.Println(i, j)
		}
	}
	// Output:
	// 0 0
	// 1 0
}

func Example_fallthrough() {
	switch n := 1; n {
	case 1:
		fmt.Println("one")
		fallthrough
	case 2:
		fmt.Println("two")
	case 3:
		fmt.Println("three")
	}
	// Output:
	// one
	// two
}

type Status string

func Example_conversions() {
	s := Status("done")
	n := 65
	fmt.Println(len(s), string(rune(n)), fmt.Sprint(n))
	// Output:
	// 4 A 65
}
