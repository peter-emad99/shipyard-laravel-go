//go:build !solution

package panics

// Protect runs fn. When fn panics, it returns an error containing the panic
// value instead of crashing: "recovered: boom".
func Protect(fn func() error) (err error) {
	return fn()
}

// First returns the first name, or "" when there are none. It must not panic.
func First(names []string) string {
	return names[0]
}
