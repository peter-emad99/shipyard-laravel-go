//go:build solution

package variables

import "strings"

func Priority(requested string) string {
	priority := "medium"
	if requested != "" {
		priority = strings.ToLower(requested)
	}
	return priority
}

func Percent(done, total int) int {
	if total == 0 {
		return 0
	}
	return done * 100 / total
}
