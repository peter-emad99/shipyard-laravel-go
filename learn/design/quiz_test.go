package design_test

import (
	"bytes"
	"fmt"
	"io"
	"strings"
	"time"
)

func countBytes(r io.Reader) int {
	data, _ := io.ReadAll(r)
	return len(data)
}

func Example_acceptInterfaces() {
	fmt.Println(countBytes(strings.NewReader("hello")), countBytes(bytes.NewBufferString("hi")))
	// Output:
	// 5 2
}

type Greeter struct {
	Now func() time.Time
}

func (g Greeter) Greeting() string {
	if g.Now().Hour() < 12 {
		return "Good morning"
	}
	return "Good afternoon"
}

func Example_injectDependency() {
	nineAM := func() time.Time { return time.Date(2026, 1, 5, 9, 0, 0, 0, time.UTC) }
	fmt.Println(Greeter{Now: nineAM}.Greeting())
	// Output:
	// Good morning
}
