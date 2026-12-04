//go:build solution

package functions

import "strings"

func SplitName(full string) (first, last string, ok bool) {
	first, last, ok = strings.Cut(full, " ")
	if !ok {
		return "", "", false
	}
	return first, last, true
}

func Total(estimates ...int) int {
	total := 0
	for _, estimate := range estimates {
		total += estimate
	}
	return total
}
