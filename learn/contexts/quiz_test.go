package contexts_test

import (
	"context"
	"errors"
	"fmt"
	"time"
)

func Example_cancelPropagates() {
	parent, cancel := context.WithCancel(context.Background())
	child, stop := context.WithTimeout(parent, time.Hour)
	defer stop()
	fmt.Println(child.Err())
	cancel()
	fmt.Println(child.Err(), errors.Is(child.Err(), context.Canceled))
	// Output:
	// <nil>
	// context canceled true
}

type userKey struct{}

func Example_values() {
	ctx := context.WithValue(context.Background(), userKey{}, "ada")
	child, stop := context.WithTimeout(ctx, time.Second)
	defer stop()
	name, ok := child.Value(userKey{}).(string)
	fmt.Println(name, ok, ctx.Value("user"))
	// Output:
	// ada true <nil>
}
