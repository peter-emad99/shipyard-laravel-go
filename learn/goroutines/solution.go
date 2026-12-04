//go:build solution

package goroutines

import "sync"

func FetchAll(ids []int, fetch func(int) string) []string {
	results := make([]string, len(ids))

	var wg sync.WaitGroup
	for i, id := range ids {
		wg.Go(func() { results[i] = fetch(id) })
	}
	wg.Wait()

	return results
}
