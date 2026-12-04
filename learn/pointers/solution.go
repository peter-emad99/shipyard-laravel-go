//go:build solution

package pointers

import "fmt"

type Task struct {
	Title      string
	AssigneeID *int64
}

func Assignee(task Task) string {
	if task.AssigneeID == nil {
		return "unassigned"
	}
	return fmt.Sprintf("user %d", *task.AssigneeID)
}

func Rename(task *Task, title string) {
	task.Title = title
}
