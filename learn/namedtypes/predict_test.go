package namedtypes

import "fmt"

type role string

func Example_predict() {
	var value any = role("editor")

	_, isString := value.(string)
	r, isRole := value.(role)

	fmt.Println(isString)
	fmt.Println(r, isRole)
	fmt.Println(role("banana"))
	// Output:
	// false
	// editor true
	// banana
}
