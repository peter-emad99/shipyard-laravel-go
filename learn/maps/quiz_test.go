package maps_test

import "fmt"

func Example_missingKey() {
	counts := map[string]int{"open": 2}
	n, ok := counts["done"]
	fmt.Println(counts["done"], n, ok, len(counts))
	// Output:
	// 0 0 false 1
}

func Example_mapsShare() {
	labels := map[string]string{}
	alias := labels
	alias["review"] = "In review"
	fmt.Println(len(labels), labels["review"])
	// Output:
	// 1 In review
}

func Example_printedSorted() {
	fmt.Println(map[string]int{"todo": 3, "done": 1, "review": 2})
	// Output:
	// map[done:1 review:2 todo:3]
}
