//go:build solution

package closures

func Counter() func() int {
	count := 0
	return func() int {
		count++
		return count
	}
}

type Handler func(name string) string

type Middleware func(next Handler) Handler

func Chain(handler Handler, middleware ...Middleware) Handler {
	for i := len(middleware) - 1; i >= 0; i-- {
		handler = middleware[i](handler)
	}
	return handler
}
