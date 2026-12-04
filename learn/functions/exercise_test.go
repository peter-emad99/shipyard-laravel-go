package functions

import "testing"

func TestSplitName(t *testing.T) {
	first, last, ok := SplitName("Ada Lovelace")
	if first != "Ada" || last != "Lovelace" || !ok {
		t.Errorf("got %q, %q, %v", first, last, ok)
	}

	if first, last, ok := SplitName("Prince"); first != "" || last != "" || ok {
		t.Errorf("no space: got %q, %q, %v", first, last, ok)
	}
}

func TestTotal(t *testing.T) {
	if got := Total(1, 2, 3); got != 6 {
		t.Errorf("Total(1, 2, 3) = %d, want 6", got)
	}
	if got := Total([]int{4, 5}...); got != 9 {
		t.Errorf("Total(slice...) = %d, want 9", got)
	}
	if got := Total(); got != 0 {
		t.Errorf("Total() = %d, want 0", got)
	}
}
