//go:build solution

package maps

func Count(statuses []string) map[string]int {
	counts := make(map[string]int)
	for _, status := range statuses {
		counts[status]++
	}
	return counts
}

func Unique(names []string) []string {
	seen := make(map[string]bool)
	var result []string
	for _, name := range names {
		if seen[name] {
			continue
		}
		seen[name] = true
		result = append(result, name)
	}
	return result
}
