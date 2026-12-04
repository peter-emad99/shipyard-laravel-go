//go:build !solution

package generics

// Map applies fn to every item: Map([]int{1, 2}, strconv.Itoa) is ["1" "2"].
func Map[T, R any](items []T, fn func(T) R) []R {
	return nil
}

// Optional remembers whether a value was given, like validation.Sometimes.
type Optional[T any] struct {
	Value   T
	Present bool
}

// Some returns an Optional that is set.
func Some[T any](value T) Optional[T] {
	return Optional[T]{}
}

// Or returns the value when it is set, otherwise the fallback.
func (o Optional[T]) Or(fallback T) T {
	return o.Value
}
