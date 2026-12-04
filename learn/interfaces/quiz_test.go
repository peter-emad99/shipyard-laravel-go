package interfaces_test

import (
	"fmt"
)

type Status int

func (s Status) String() string { return [...]string{"open", "done"}[s] }

func Example_stringer() {
	fmt.Println(Status(1), int(Status(1)))
	// Output:
	// done 1
}

type NotFound struct{}

func (*NotFound) Error() string { return "not found" }

func find() *NotFound { return nil }

func Example_nilInterface() {
	p := find()
	var err error = p
	fmt.Println(p == nil, err == nil)
	// Output:
	// true false
}
