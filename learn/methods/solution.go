//go:build solution

package methods

import "fmt"

type Checklist struct {
	items []string
	done  int
}

func (c *Checklist) Add(item string) {
	c.items = append(c.items, item)
}

func (c *Checklist) CompleteOne() {
	if c.done < len(c.items) {
		c.done++
	}
}

func (c *Checklist) Progress() string {
	return fmt.Sprintf("%d/%d", c.done, len(c.items))
}
