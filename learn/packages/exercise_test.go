package packages_test

import (
	"testing"

	"learn/packages"
)

func TestSlug(t *testing.T) {
	if got := packages.Slug("  Website Relaunch "); got != "website-relaunch" {
		t.Errorf("Slug() = %q, want %q", got, "website-relaunch")
	}
}
