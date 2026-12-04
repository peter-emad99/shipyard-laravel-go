//go:build !solution

package slices

// Positive returns only the numbers above zero, in order.
// It must not change the input.
func Positive(numbers []int) []int {
	return nil
}

// RemoveAt returns ids without the item at index i.
// The result is right, but it damages the caller's slice. Fix that.
func RemoveAt(ids []int, i int) []int {
	return append(ids[:i], ids[i+1:]...)
}
