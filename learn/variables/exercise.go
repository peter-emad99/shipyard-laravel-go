//go:build !solution

package variables

import "strings"

// Priority returns the requested priority, or "medium" when none was requested.
// This compiles, but it always returns "medium". Find out why.
func Priority(requested string) string {
	priority := "medium"
	if requested != "" {
		priority := strings.ToLower(requested)
		_ = priority
	}
	return priority
}

// Percent returns how much is done, from 0 to 100. With no tasks it returns 0.
// 3 of 4 should be 75, but this returns 0.
func Percent(done, total int) int {
	if total == 0 {
		return 0
	}
	return done / total * 100
}
