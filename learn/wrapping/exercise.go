//go:build !solution

package wrapping

import "errors"

var ErrNotFound = errors.New("not found")

type FieldError struct{ Field string }

func (e *FieldError) Error() string { return "invalid " + e.Field }

// Load returns the title for an id. When the id is missing, wrap ErrNotFound
// so the message is "loading task 9: not found" and errors.Is still works.
func Load(titles map[int]string, id int) (string, error) {
	return titles[id], nil
}

// InvalidField returns the field of a FieldError anywhere in the chain.
func InvalidField(err error) (field string, ok bool) {
	return "", false
}
