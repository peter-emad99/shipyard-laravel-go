package tabletests_test

import "fmt"

func Example_table() {
	cases := []struct {
		name string
		in   int
		want int
	}{
		{"zero", 0, 0},
		{"one", 1, 2},
		{"many", 5, 11},
	}
	for _, tc := range cases {
		fmt.Println(tc.name, tc.in*2 == tc.want)
	}
	// Output:
	// zero true
	// one true
	// many false
}
