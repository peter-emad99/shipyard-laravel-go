//go:build !solution

package contexts

import "context"

type actorKey struct{}

// WithActor returns a context that carries the actor's id.
func WithActor(ctx context.Context, id int64) context.Context {
	return ctx
}

// Actor returns the id from WithActor. ok is false when there is none.
func Actor(ctx context.Context) (id int64, ok bool) {
	return 0, false
}

// Each calls fn for every id. Before each call it checks ctx, and returns
// ctx.Err() without calling fn when the context has ended.
func Each(ctx context.Context, ids []int, fn func(int)) error {
	for _, id := range ids {
		fn(id)
	}
	return nil
}
