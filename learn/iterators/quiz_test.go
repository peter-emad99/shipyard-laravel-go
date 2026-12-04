package iterators_test

import (
	"fmt"
	"iter"
	"maps"
	"slices"
)

func upTo(n int) iter.Seq[int] {
	return func(yield func(int) bool) {
		for i := 1; i <= n; i++ {
			fmt.Println("making", i)
			if !yield(i) {
				return
			}
		}
	}
}

func Example_lazy() {
	numbers := upTo(2)
	fmt.Println("created")
	fmt.Println(slices.Collect(numbers))
	// Output:
	// created
	// making 1
	// making 2
	// [1 2]
}

func Example_sortedKeys() {
	open := map[string]int{"review": 2, "todo": 5, "doing": 1}
	fmt.Println(slices.Sorted(maps.Keys(open)))
	// Output:
	// [doing review todo]
}
