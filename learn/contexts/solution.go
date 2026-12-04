//go:build solution

package contexts

import "context"

type actorKey struct{}

func WithActor(ctx context.Context, id int64) context.Context {
	return context.WithValue(ctx, actorKey{}, id)
}

func Actor(ctx context.Context) (id int64, ok bool) {
	id, ok = ctx.Value(actorKey{}).(int64)
	return id, ok
}

func Each(ctx context.Context, ids []int, fn func(int)) error {
	for _, id := range ids {
		if err := ctx.Err(); err != nil {
			return err
		}
		fn(id)
	}
	return nil
}
