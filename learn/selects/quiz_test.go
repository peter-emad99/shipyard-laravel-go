package selects_test

import (
	"context"
	"errors"
	"fmt"
)

func Example_default() {
	jobs := make(chan string)
	select {
	case job := <-jobs:
		fmt.Println("got", job)
	default:
		fmt.Println("nothing ready")
	}
	// Output:
	// nothing ready
}

func Example_cancelled() {
	ctx, cancel := context.WithCancelCause(context.Background())
	cancel(errors.New("user left the page"))

	var never chan string // nil: receiving blocks forever
	select {
	case msg := <-never:
		fmt.Println(msg)
	case <-ctx.Done():
		fmt.Println(context.Cause(ctx))
	}
	// Output:
	// user left the page
}
