package closures

import "testing"

func TestCounter(t *testing.T) {
	a, b := Counter(), Counter()
	a()
	if got := a(); got != 2 {
		t.Errorf("second call = %d, want 2", got)
	}
	if got := b(); got != 1 {
		t.Errorf("other counter = %d, want 1", got)
	}
}

func TestChain(t *testing.T) {
	wrap := func(label string) Middleware {
		return func(next Handler) Handler {
			return func(name string) string { return label + "(" + next(name) + ")" }
		}
	}
	hello := func(name string) string { return "hi " + name }

	if got := Chain(hello, wrap("auth"), wrap("log"))("Ada"); got != "auth(log(hi Ada))" {
		t.Errorf("Chain() = %q, want auth(log(hi Ada))", got)
	}
}
