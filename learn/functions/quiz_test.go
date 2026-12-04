package functions_test

import "fmt"

func double(n int) {
	n *= 2
}

func Example_argumentsAreCopies() {
	n := 3
	double(n)
	fmt.Println(n)
	// Output:
	// 3
}

func sum(numbers ...int) int {
	total := 0
	for _, n := range numbers {
		total += n
	}
	return total
}

func Example_variadic() {
	ids := []int{1, 2, 3}
	fmt.Println(sum(), sum(4, 5), sum(ids...))
	// Output:
	// 0 9 6
}
