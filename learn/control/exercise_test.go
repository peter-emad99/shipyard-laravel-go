package control

import "testing"

func TestNext(t *testing.T) {
	for status, want := range map[string]string{"todo": "in_progress", "in_progress": "review", "review": "done"} {
		if got, ok := Next(status); got != want || !ok {
			t.Errorf("Next(%q) = %q, %v; want %q, true", status, got, ok, want)
		}
	}
	for _, status := range []string{"done", "banana"} {
		if got, ok := Next(status); got != "" || ok {
			t.Errorf("Next(%q) = %q, %v; want \"\", false", status, got, ok)
		}
	}
}

func TestCountOpen(t *testing.T) {
	if got := CountOpen([]string{"todo", "done", "review"}); got != 2 {
		t.Errorf("CountOpen() = %d, want 2", got)
	}
}
