//go:build !solution

package goroutines

// FetchAll calls fetch for every id at the same time, waits for all of them,
// and returns the results in the same order as ids.
func FetchAll(ids []int, fetch func(int) string) []string {
	results := make([]string, len(ids))
	for i, id := range ids {
		results[i] = fetch(id)
	}
	return results
}
