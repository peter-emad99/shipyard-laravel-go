package iterators

import (
	"fmt"
	"iter"
)

func countdown(n int) iter.Seq[int] {
	return func(yield func(int) bool) {
		for i := n; i > 0; i-- {
			fmt.Println("yield", i)
			if !yield(i) {
				fmt.Println("stopped")
				return
			}
		}
	}
}

func Example_predict() {
	for n := range countdown(3) {
		fmt.Println("got", n)
		if n == 2 {
			break
		}
	}
	// Output:
	// yield 3
	// got 3
	// yield 2
	// got 2
	// stopped
}
