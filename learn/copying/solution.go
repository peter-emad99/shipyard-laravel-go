//go:build solution

package copying

import "slices"

type Task struct {
	Title string
	Done  bool
}

type Board struct {
	Name  string
	Tasks []Task
}

func CompleteAll(tasks []Task) {
	for i := range tasks {
		tasks[i].Done = true
	}
}

func Clone(board Board) Board {
	board.Tasks = slices.Clone(board.Tasks)
	return board
}
