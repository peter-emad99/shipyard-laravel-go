package interfaces

import "fmt"

type missing struct{}

func (*missing) Error() string { return "missing" }

func find() error {
	var err *missing
	return err
}

func Example_predict() {
	err := find()
	fmt.Println(err == nil)
	// Output:
	// false
}
