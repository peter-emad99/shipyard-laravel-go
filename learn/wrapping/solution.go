//go:build solution

package wrapping

import (
	"errors"
	"fmt"
)

var ErrNotFound = errors.New("not found")

type FieldError struct{ Field string }

func (e *FieldError) Error() string { return "invalid " + e.Field }

func Load(titles map[int]string, id int) (string, error) {
	title, ok := titles[id]
	if !ok {
		return "", fmt.Errorf("loading task %d: %w", id, ErrNotFound)
	}
	return title, nil
}

func InvalidField(err error) (field string, ok bool) {
	fieldErr, ok := errors.AsType[*FieldError](err)
	if !ok {
		return "", false
	}
	return fieldErr.Field, true
}
