package channels

import (
	"testing"
	"time"
)

func TestSquares(t *testing.T) {
	out := Squares([]int{1, 2, 3})
	for _, want := range []int{1, 4, 9} {
		if got, ok := receive(t, out); got != want || !ok {
			t.Errorf("received %d, %v; want %d, true", got, ok, want)
		}
	}
	if _, ok := receive(t, out); ok {
		t.Error("the channel should be closed after the last square")
	}
}

func TestSum(t *testing.T) {
	in := make(chan int, 3)
	in <- 1
	in <- 4
	in <- 9
	close(in)

	if got := Sum(in); got != 14 {
		t.Errorf("Sum() = %d, want 14", got)
	}
}

func receive(t *testing.T, ch <-chan int) (int, bool) {
	t.Helper()
	select {
	case n, ok := <-ch:
		return n, ok
	case <-time.After(time.Second):
		t.Fatal("waited one second: nothing was sent and the channel was not closed")
		return 0, false
	}
}
