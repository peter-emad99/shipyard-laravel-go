//go:build !solution

package functions

// SplitName splits "Ada Lovelace" into its first and last name.
// ok is false when there is no space. Look up strings.Cut.
func SplitName(full string) (first, last string, ok bool) {
	return "", "", false
}

// Total adds any number of estimates: Total(1, 2, 3) is 6.
func Total(estimates ...int) int {
	return 0
}
