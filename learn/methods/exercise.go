//go:build !solution

package methods

type Checklist struct {
	items []string
	done  int
}

// Add appends an item. It compiles, but the item disappears. Fix the receiver.
func (c Checklist) Add(item string) {
	c.items = append(c.items, item)
}

// CompleteOne marks one more item done, but never more than there are.
func (c *Checklist) CompleteOne() {
}

// Progress returns text such as "1/3".
func (c *Checklist) Progress() string {
	return ""
}
