package panics

import "testing"

func TestProtect(t *testing.T) {
	if err := Protect(func() error { return nil }); err != nil {
		t.Errorf("no panic: err = %v", err)
	}

	defer func() {
		if recover() != nil {
			t.Error("the panic escaped from Protect")
		}
	}()
	if err := Protect(func() error { panic("boom") }); err == nil || err.Error() != "recovered: boom" {
		t.Errorf("err = %v, want recovered: boom", err)
	}
}

func TestFirst(t *testing.T) {
	if got := First([]string{"Ada", "Bob"}); got != "Ada" {
		t.Errorf("First() = %q, want Ada", got)
	}

	defer func() {
		if recover() != nil {
			t.Error("First(nil) panicked")
		}
	}()
	if got := First(nil); got != "" {
		t.Errorf("First(nil) = %q", got)
	}
}
