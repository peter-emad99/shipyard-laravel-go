//go:build !solution

package control

// Next returns the status that follows: todo, in_progress, review, done.
// ok is false for done and for anything unknown. Use a switch.
func Next(status string) (next string, ok bool) {
	return "", false
}

// CountOpen counts the statuses that are not "done". Use range.
func CountOpen(statuses []string) int {
	return 0
}
