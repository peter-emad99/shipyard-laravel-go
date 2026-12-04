//go:build !solution

package packages

import "strings"

// Make this function callable from another package.
// The test lives in package packages_test, so it only sees exported names.
func slug(title string) string {
	return strings.ReplaceAll(strings.ToLower(strings.TrimSpace(title)), " ", "-")
}
