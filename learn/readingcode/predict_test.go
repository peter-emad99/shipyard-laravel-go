package readingcode

import (
	"fmt"
	"strings"
)

type Handler func(string) string

func (h Handler) Serve(s string) string { return h(s) }

func logged(next Handler) Handler {
	return func(s string) string { return "[" + next(s) + "]" }
}

func Example_predict() {
	h := logged(logged(strings.ToUpper))
	fmt.Println(h.Serve("go"))
	// Output:
	// [[GO]]
}
