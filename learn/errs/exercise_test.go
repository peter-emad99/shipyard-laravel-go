package errs

import "testing"

func TestEstimate(t *testing.T) {
	if got, err := Estimate("8"); got != 8 || err != nil {
		t.Errorf("Estimate(8) = %d, %v", got, err)
	}
	for _, text := range []string{"soon", "", "0", "-2"} {
		if got, err := Estimate(text); got != 0 || err == nil {
			t.Errorf("Estimate(%q) = %d, %v; want 0 and an error", text, got, err)
		}
	}
}
