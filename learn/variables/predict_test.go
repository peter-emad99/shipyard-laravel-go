package variables

import "fmt"

func Example_predict() {
	count := 1
	if true {
		count := 2
		fmt.Println("inside:", count)
	}
	fmt.Println("outside:", count)

	var name string
	var tags []string
	fmt.Printf("%q %v\n", name, tags == nil)
	// Output:
	// inside: 2
	// outside: 1
	// "" true
}
