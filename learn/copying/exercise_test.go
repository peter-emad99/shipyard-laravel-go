package copying

import "testing"

func TestCompleteAll(t *testing.T) {
	tasks := []Task{{Title: "A"}, {Title: "B"}}
	CompleteAll(tasks)
	for _, task := range tasks {
		if !task.Done {
			t.Errorf("task %s is not done", task.Title)
		}
	}
}

func TestClone(t *testing.T) {
	original := Board{Name: "Launch", Tasks: []Task{{Title: "A"}}}
	clone := Clone(original)
	clone.Tasks[0].Title = "Changed"

	if original.Tasks[0].Title != "A" {
		t.Error("changing the clone changed the original")
	}
	if clone.Name != "Launch" || len(clone.Tasks) != 1 {
		t.Errorf("clone = %+v", clone)
	}
}
