//go:build !solution

package channels

// Squares sends the square of every number, then closes the channel.
// It returns straight away and does the sending in a goroutine.
func Squares(numbers []int) <-chan int {
	out := make(chan int)
	close(out)
	return out
}

// Sum adds everything it receives until the channel is closed.
func Sum(in <-chan int) int {
	return 0
}
