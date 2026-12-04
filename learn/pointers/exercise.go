//go:build !solution

package pointers

type Task struct {
	Title      string
	AssigneeID *int64
}

// Assignee returns "user 7", or "unassigned" when there is no assignee.
func Assignee(task Task) string {
	return ""
}

// Rename should change the caller's task. Right now it changes nothing.
func Rename(task *Task, title string) {
	task = &Task{Title: title}
	_ = task
}
