package memory

import (
	"fmt"
	"testing"
)

type point struct{ X, Y int }

var sink *point

//go:noinline
func onStack() int {
	p := point{1, 2}
	return p.X + p.Y
}

//go:noinline
func onHeap() {
	p := point{1, 2}
	sink = &p
}

func Example_predict() {
	fmt.Println(testing.AllocsPerRun(100, func() { onStack() }))
	fmt.Println(testing.AllocsPerRun(100, onHeap))
	// Output:
	// 0
	// 1
}
