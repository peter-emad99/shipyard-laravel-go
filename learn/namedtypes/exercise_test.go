package namedtypes

import "testing"

func TestParse(t *testing.T) {
	if got, err := Parse("done"); got != Done || err != nil {
		t.Errorf("Parse(done) = %q, %v", got, err)
	}
	if _, err := Parse("banana"); err == nil {
		t.Error("Parse(banana) should return an error")
	}
}

func TestDescribe(t *testing.T) {
	for _, tc := range []struct {
		value any
		want  string
	}{{Done, "status done"}, {3, "number 3"}, {"done", "unknown"}, {nil, "unknown"}} {
		if got := Describe(tc.value); got != tc.want {
			t.Errorf("Describe(%v) = %q, want %q", tc.value, got, tc.want)
		}
	}
}
