package panics_test

import "fmt"

func safely(work func()) (err error) {
	defer func() {
		if r := recover(); r != nil {
			err = fmt.Errorf("recovered: %v", r)
		}
	}()
	work()
	return nil
}

func Example_recover() {
	err := safely(func() {
		var counts map[string]int
		counts["open"]++
	})
	fmt.Println(err)
	// Output:
	// recovered: assignment to entry in nil map
}

func Example_deferDuringPanic() {
	err := safely(func() {
		defer fmt.Println("cleanup")
		panic("boom")
	})
	fmt.Println(err)
	// Output:
	// cleanup
	// recovered: boom
}
