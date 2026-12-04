package wrapping_test

import (
	"errors"
	"fmt"
)

var ErrNotFound = errors.New("not found")

func Example_wrapW() {
	err := fmt.Errorf("loading project %d: %w", 7, ErrNotFound)
	fmt.Println(err)
	fmt.Println(errors.Is(err, ErrNotFound))
	// Output:
	// loading project 7: not found
	// true
}

func Example_wrapV() {
	err := fmt.Errorf("loading project %d: %v", 7, ErrNotFound)
	fmt.Println(errors.Is(err, ErrNotFound))
	// Output:
	// false
}

type LimitError struct{ Limit int }

func (e *LimitError) Error() string { return fmt.Sprintf("over the limit of %d", e.Limit) }

func Example_asType() {
	err := fmt.Errorf("uploading: %w", &LimitError{Limit: 10})
	if limit, ok := errors.AsType[*LimitError](err); ok {
		fmt.Println(limit.Limit, err)
	}
	// Output:
	// 10 uploading: over the limit of 10
}
