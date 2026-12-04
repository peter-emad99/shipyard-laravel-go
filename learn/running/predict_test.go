package running

import "fmt"

var visits int // one variable for the whole process

func handle(name string) string {
	greeting := "hello " + name // a new variable on every call
	visits++
	return fmt.Sprintf("%s (visit %d)", greeting, visits)
}

func Example_predict() {
	fmt.Println(handle("Ada"))
	fmt.Println(handle("Bob"))
	// Output:
	// hello Ada (visit 1)
	// hello Bob (visit 2)
}
