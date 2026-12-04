package idioms_test

import (
	"fmt"
	"time"
)

type Options struct {
	Retries int
	Timeout time.Duration
}

func (o Options) timeout() time.Duration {
	if o.Timeout == 0 {
		return 30 * time.Second
	}
	return o.Timeout
}

func Example_usefulZero() {
	fmt.Println(Options{}.timeout(), Options{Timeout: time.Second}.timeout())
	// Output:
	// 30s 1s
}

func Example_commaOk() {
	m := map[string]int{}
	_, inMap := m["x"]

	var v any = "text"
	_, isInt := v.(int)

	ch := make(chan int)
	close(ch)
	_, open := <-ch

	fmt.Println(inMap, isInt, open)
	// Output:
	// false false false
}
