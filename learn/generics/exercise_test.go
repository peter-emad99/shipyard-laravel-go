package generics

import (
	"slices"
	"strconv"
	"testing"
)

func TestMap(t *testing.T) {
	if got := Map([]int{1, 2}, strconv.Itoa); !slices.Equal(got, []string{"1", "2"}) {
		t.Errorf("Map() = %v", got)
	}
}

func TestOptional(t *testing.T) {
	var absent Optional[string]
	if got := absent.Or("medium"); got != "medium" {
		t.Errorf("absent.Or() = %q, want medium", got)
	}
	if got := Some("").Or("medium"); got != "" {
		t.Errorf("a set empty string must win, got %q", got)
	}
	if got := Some(3).Or(9); got != 3 {
		t.Errorf("Some(3).Or(9) = %d, want 3", got)
	}
}
