package running

import (
	"fmt"
	"strings"
)

var steps []string

var a = step("a = b + 1", b+1)
var b = step("b = 1", 1)

func step(name string, value int) int {
	steps = append(steps, name)
	return value
}

func init() {
	steps = append(steps, "init()")
}

func Example_initOrder() {
	fmt.Println(strings.Join(steps, " → "))
	// Output:
	// b = 1 → a = b + 1 → init()
}

func Example_deferOrder() {
	func() {
		defer fmt.Println("deferred: runs when the function returns")
		fmt.Println("body")
	}()
	fmt.Println("after the call")
	// Output:
	// body
	// deferred: runs when the function returns
	// after the call
}
