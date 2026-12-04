package tabletests

import (
	"regexp"
	"strings"
	"testing"
)

func passes(slug func(string) string) bool {
	for _, tc := range Cases() {
		if slug(tc.Input) != tc.Want {
			return false
		}
	}
	return true
}

func TestCorrectSlugPasses(t *testing.T) {
	for _, tc := range Cases() {
		t.Run(tc.Name, func(t *testing.T) {
			got := strings.Join(strings.Fields(strings.ToLower(tc.Input)), "-")
			if got != tc.Want {
				t.Errorf("a correct Slug(%q) = %q, but your case wants %q", tc.Input, got, tc.Want)
			}
		})
	}
}

func TestBrokenSlugsAreCaught(t *testing.T) {
	for name, slug := range map[string]func(string) string{
		"forgets to lowercase": func(s string) string { return strings.Join(strings.Fields(s), "-") },
		"forgets to trim": func(s string) string {
			return regexp.MustCompile(` +`).ReplaceAllString(strings.ToLower(s), "-")
		},
		"replaces only the first space": func(s string) string {
			return strings.Replace(strings.ToLower(strings.TrimSpace(s)), " ", "-", 1)
		},
		"doubles dashes": func(s string) string {
			return strings.ReplaceAll(strings.ToLower(strings.TrimSpace(s)), " ", "-")
		},
	} {
		t.Run(name, func(t *testing.T) {
			if passes(slug) {
				t.Error("no case in your table catches this bug")
			}
		})
	}
}
