//go:build solution

package mutexes

import "sync"

type Hits struct {
	mu     sync.Mutex
	counts map[string]int
}

func (h *Hits) Add(page string) {
	h.mu.Lock()
	defer h.mu.Unlock()

	if h.counts == nil {
		h.counts = make(map[string]int)
	}
	h.counts[page]++
}

func (h *Hits) Get(page string) int {
	h.mu.Lock()
	defer h.mu.Unlock()

	return h.counts[page]
}
