//go:build !solution

package mutexes

// Hits counts page views and is safe for many goroutines at once.
// Add a sync.Mutex field, and make the zero value ready to use.
type Hits struct {
	counts map[string]int
}

func (h *Hits) Add(page string) {
}

func (h *Hits) Get(page string) int {
	return 0
}
