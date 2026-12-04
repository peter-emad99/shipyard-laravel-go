package methods

import "testing"

func TestChecklist(t *testing.T) {
	var list Checklist
	if got := list.Progress(); got != "0/0" {
		t.Errorf("empty Progress() = %q, want 0/0", got)
	}

	list.Add("Write it")
	list.Add("Test it")
	list.CompleteOne()
	if got := list.Progress(); got != "1/2" {
		t.Errorf("Progress() = %q, want 1/2", got)
	}

	list.CompleteOne()
	list.CompleteOne()
	if got := list.Progress(); got != "2/2" {
		t.Errorf("Progress() = %q, want 2/2", got)
	}
}
