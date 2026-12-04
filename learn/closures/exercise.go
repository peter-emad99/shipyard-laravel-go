//go:build !solution

package closures

// Counter returns a function that returns 1, then 2, then 3...
// Each Counter has its own count.
func Counter() func() int {
	return func() int { return 0 }
}

type Handler func(name string) string

type Middleware func(next Handler) Handler

// Chain wraps handler so the first middleware is the outermost one.
func Chain(handler Handler, middleware ...Middleware) Handler {
	return handler
}
