//go:build !solution

package runes

// Shorten keeps the first max characters, so Shorten("café au lait", 4) is "café".
// This version cuts bytes, which breaks é in half.
func Shorten(text string, max int) string {
	if len(text) <= max {
		return text
	}
	return text[:max]
}

// Initials returns the first character of each word: "ada lovelace" is "al".
func Initials(name string) string {
	return ""
}
