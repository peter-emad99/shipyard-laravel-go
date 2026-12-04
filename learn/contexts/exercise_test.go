package contexts

import (
	"context"
	"errors"
	"testing"
)

func TestActor(t *testing.T) {
	if _, ok := Actor(t.Context()); ok {
		t.Error("a plain context has no actor")
	}
	if id, ok := Actor(WithActor(t.Context(), 7)); id != 7 || !ok {
		t.Errorf("Actor() = %d, %v; want 7, true", id, ok)
	}
}

func TestEachStopsWhenCanceled(t *testing.T) {
	ctx, cancel := context.WithCancel(t.Context())
	defer cancel()

	var seen []int
	err := Each(ctx, []int{1, 2, 3}, func(id int) {
		seen = append(seen, id)
		if id == 2 {
			cancel()
		}
	})

	if !errors.Is(err, context.Canceled) {
		t.Errorf("err = %v, want context.Canceled", err)
	}
	if len(seen) != 2 {
		t.Errorf("saw %v, want [1 2]", seen)
	}
}
