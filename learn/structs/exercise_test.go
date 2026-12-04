package structs

import "testing"

func TestNewTask(t *testing.T) {
	want := Task{Title: "Ship v1", Status: "todo", Points: 1}
	if got := NewTask("Ship v1"); got != want {
		t.Errorf("NewTask() = %+v, want %+v", got, want)
	}
}

func TestIsBlank(t *testing.T) {
	if !IsBlank(Task{}) {
		t.Error("an empty Task should be blank")
	}
	if IsBlank(Task{Points: 1}) {
		t.Error("a Task with points is not blank")
	}
}
