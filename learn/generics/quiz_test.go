package generics_test

import (
	"fmt"
	"strconv"
)

func Map[T, R any](items []T, f func(T) R) []R {
	out := make([]R, 0, len(items))
	for _, item := range items {
		out = append(out, f(item))
	}
	return out
}

func Example_mapInferred() {
	fmt.Printf("%q\n", Map([]int{1, 2, 3}, strconv.Itoa))
	// Output:
	// ["1" "2" "3"]
}

type Minutes int

func Sum[T ~int | ~float64](values ...T) T {
	var total T
	for _, v := range values {
		total += v
	}
	return total
}

func Example_constraint() {
	total := Sum(Minutes(10), 20)
	fmt.Printf("%v %T %v\n", total, total, Sum(1.5, 2))
	// Output:
	// 30 generics_test.Minutes 3.5
}
