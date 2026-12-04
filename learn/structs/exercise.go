//go:build !solution

package structs

type Task struct {
	Title  string
	Status string
	Points int
}

// NewTask returns a task with this title, status "todo" and 1 point.
func NewTask(title string) Task {
	return Task{}
}

// IsBlank reports whether the task was never filled in.
// You can write this without naming a single field.
func IsBlank(task Task) bool {
	return false
}
