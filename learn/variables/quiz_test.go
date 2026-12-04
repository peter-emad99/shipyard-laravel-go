package variables_test

import "fmt"

func Example_shadowing() {
	status := "open"
	if true {
		status := "done"
		_ = status
	}
	fmt.Println(status)
	// Output:
	// open
}

func Example_zeroValues() {
	var count int
	var title string
	var owner *string
	var done bool
	var tags []string
	fmt.Printf("%d %q %v %v %v\n", count, title, owner, done, tags == nil)
	// Output:
	// 0 "" <nil> false true
}

func Example_division() {
	done, total := 3, 4
	fmt.Println(done/total*100, float64(done)/float64(total)*100)
	// Output:
	// 0 75
}
