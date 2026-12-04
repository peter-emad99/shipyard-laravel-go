package wrapping

import (
	"errors"
	"fmt"
	"testing"
)

func TestLoad(t *testing.T) {
	titles := map[int]string{1: "Ship v1"}
	if got, err := Load(titles, 1); got != "Ship v1" || err != nil {
		t.Errorf("Load(1) = %q, %v", got, err)
	}

	_, err := Load(titles, 9)
	if !errors.Is(err, ErrNotFound) {
		t.Fatalf("err = %v, want it to wrap ErrNotFound", err)
	}
	if err.Error() != "loading task 9: not found" {
		t.Errorf("message = %q", err.Error())
	}
}

func TestInvalidField(t *testing.T) {
	err := fmt.Errorf("saving: %w", &FieldError{Field: "title"})
	if field, ok := InvalidField(err); field != "title" || !ok {
		t.Errorf("InvalidField() = %q, %v", field, ok)
	}
	if field, ok := InvalidField(errors.New("other")); field != "" || ok {
		t.Errorf("other error: got %q, %v", field, ok)
	}
}
