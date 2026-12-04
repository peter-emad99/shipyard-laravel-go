//go:build solution

package control

func Next(status string) (next string, ok bool) {
	switch status {
	case "todo":
		return "in_progress", true
	case "in_progress":
		return "review", true
	case "review":
		return "done", true
	default:
		return "", false
	}
}

func CountOpen(statuses []string) int {
	open := 0
	for _, status := range statuses {
		if status != "done" {
			open++
		}
	}
	return open
}
