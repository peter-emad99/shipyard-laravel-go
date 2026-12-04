package runes

import "testing"

func TestShorten(t *testing.T) {
	if got := Shorten("café au lait", 4); got != "café" {
		t.Errorf("Shorten() = %q, want café", got)
	}
	if got := Shorten("مرحبا", 5); got != "مرحبا" {
		t.Errorf("five characters fit in five, got %q", got)
	}
	if got := Shorten("go", 9); got != "go" {
		t.Errorf("Shorten(go, 9) = %q", got)
	}
}

func TestInitials(t *testing.T) {
	if got := Initials("ada lovelace"); got != "al" {
		t.Errorf("Initials() = %q, want al", got)
	}
	if got := Initials("émile  zola"); got != "éz" {
		t.Errorf("Initials() = %q, want éz", got)
	}
}
