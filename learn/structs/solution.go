//go:build solution

package structs

type Task struct {
	Title  string
	Status string
	Points int
}

func NewTask(title string) Task {
	return Task{Title: title, Status: "todo", Points: 1}
}

func IsBlank(task Task) bool {
	return task == Task{}
}
