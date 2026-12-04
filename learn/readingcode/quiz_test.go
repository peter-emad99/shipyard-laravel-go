package readingcode_test

import (
	"errors"
	"fmt"
)

func load() (int, error) { return 1, nil }
func save() (int, error) { return 0, errors.New("disk full") }

func Example_redeclare() {
	a, err := load()
	first := &err
	b, err := save()
	fmt.Println(a, b, first == &err, err)
	// Output:
	// 1 0 true disk full
}
