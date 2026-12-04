package pointers

import "testing"

func TestAssignee(t *testing.T) {
	if got := Assignee(Task{}); got != "unassigned" {
		t.Errorf("no assignee: got %q", got)
	}

	id := int64(7)
	if got := Assignee(Task{AssigneeID: &id}); got != "user 7" {
		t.Errorf("assignee 7: got %q", got)
	}
}

func TestRename(t *testing.T) {
	id := int64(7)
	task := Task{Title: "Old", AssigneeID: &id}
	Rename(&task, "New")

	if task.Title != "New" {
		t.Errorf("Title = %q, want New", task.Title)
	}
	if task.AssigneeID != &id {
		t.Error("Rename must leave the assignee alone")
	}
}
