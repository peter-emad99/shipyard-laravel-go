//go:build !solution

package copying

type Task struct {
	Title string
	Done  bool
}

type Board struct {
	Name  string
	Tasks []Task
}

// CompleteAll should mark every task done. Right now it changes copies.
func CompleteAll(tasks []Task) {
	for _, task := range tasks {
		task.Done = true
	}
}

// Clone returns a board that shares nothing with the original.
func Clone(board Board) Board {
	return board
}
