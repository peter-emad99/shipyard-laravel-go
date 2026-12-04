//go:build !solution

package errs

import "strconv"

// Estimate reads a number of hours such as "8".
// Return an error when it isn't a number, or is below 1.
// On an error, the number must be 0.
func Estimate(text string) (int, error) {
	hours, _ := strconv.Atoi(text)
	return hours, nil
}
