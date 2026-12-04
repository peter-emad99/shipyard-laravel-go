package slices

import (
	"slices"
	"testing"
)

func TestPositive(t *testing.T) {
	input := []int{3, -1, 0, 7}
	if got := Positive(input); !slices.Equal(got, []int{3, 7}) {
		t.Errorf("Positive() = %v, want [3 7]", got)
	}
	if !slices.Equal(input, []int{3, -1, 0, 7}) {
		t.Errorf("input changed to %v", input)
	}
}

func TestRemoveAt(t *testing.T) {
	input := []int{10, 20, 30, 40}
	if got := RemoveAt(input, 1); !slices.Equal(got, []int{10, 30, 40}) {
		t.Errorf("RemoveAt() = %v, want [10 30 40]", got)
	}
	if !slices.Equal(input, []int{10, 20, 30, 40}) {
		t.Errorf("input changed to %v", input)
	}
}
