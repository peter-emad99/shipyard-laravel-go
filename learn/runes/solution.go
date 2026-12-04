//go:build solution

package runes

import "strings"

func Shorten(text string, max int) string {
	characters := []rune(text)
	if len(characters) <= max {
		return text
	}
	return string(characters[:max])
}

func Initials(name string) string {
	var initials []rune
	for _, word := range strings.Fields(name) {
		initials = append(initials, []rune(word)[0])
	}
	return string(initials)
}
