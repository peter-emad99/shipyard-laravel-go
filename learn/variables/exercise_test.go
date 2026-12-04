package variables

import "testing"

func TestPriority(t *testing.T) {
	if got := Priority(""); got != "medium" {
		t.Errorf("Priority(\"\") = %q, want medium", got)
	}
	if got := Priority("HIGH"); got != "high" {
		t.Errorf("Priority(\"HIGH\") = %q, want high", got)
	}
}

func TestPercent(t *testing.T) {
	if got := Percent(3, 4); got != 75 {
		t.Errorf("Percent(3, 4) = %d, want 75", got)
	}
	if got := Percent(0, 0); got != 0 {
		t.Errorf("Percent(0, 0) = %d, want 0", got)
	}
}
