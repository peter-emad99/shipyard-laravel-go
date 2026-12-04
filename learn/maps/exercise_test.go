package maps

import (
	"maps"
	"slices"
	"testing"
)

func TestCount(t *testing.T) {
	got := Count([]string{"todo", "done", "todo"})
	if !maps.Equal(got, map[string]int{"todo": 2, "done": 1}) {
		t.Errorf("Count() = %v", got)
	}
}

func TestUnique(t *testing.T) {
	got := Unique([]string{"Ada", "Bob", "Ada", "Cy", "Bob"})
	if !slices.Equal(got, []string{"Ada", "Bob", "Cy"}) {
		t.Errorf("Unique() = %v", got)
	}
}
