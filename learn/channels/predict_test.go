package channels

import "fmt"

func Example_predict() {
	ch := make(chan int, 2)
	ch <- 7
	close(ch)

	a, aOK := <-ch
	b, bOK := <-ch

	fmt.Println(a, aOK)
	fmt.Println(b, bOK)
	// Output:
	// 7 true
	// 0 false
}
