package contexts

import (
	"context"
	"fmt"
)

func Example_predict() {
	parent, cancelParent := context.WithCancel(context.Background())
	child, cancelChild := context.WithCancel(parent)

	cancelChild()
	fmt.Println(parent.Err(), child.Err())

	sibling, cancelSibling := context.WithCancel(parent)
	defer cancelSibling()
	cancelParent()
	fmt.Println(sibling.Err())
	// Output:
	// <nil> context canceled
	// context canceled
}
