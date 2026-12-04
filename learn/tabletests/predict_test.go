package tabletests

import "fmt"

func Example_predict() {
	type tc struct{ in, want int }
	double := func(n int) int { return n * n }

	for _, c := range []tc{{0, 0}, {2, 4}, {3, 6}} {
		fmt.Println(c.in, double(c.in) == c.want)
	}
	// Output:
	// 0 true
	// 2 true
	// 3 false
}
