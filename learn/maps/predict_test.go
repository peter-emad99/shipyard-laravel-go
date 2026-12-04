package maps

import "fmt"

func Example_predict() {
	points := map[string]int{"Ada": 0}

	ada, adaOK := points["Ada"]
	bob, bobOK := points["Bob"]
	fmt.Println(ada, adaOK)
	fmt.Println(bob, bobOK)

	var empty map[string]int
	fmt.Println(empty["Ada"], len(empty))
	// Output:
	// 0 true
	// 0 false
	// 0 0
}
