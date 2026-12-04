//go:build !solution

package tabletests

// Case is one row of a table-driven test for a slug function.
type Case struct {
	Name  string
	Input string
	Want  string
}

// Cases is your test table. Slug should trim spaces, lowercase the text, and
// turn each run of spaces into one dash. The test runs your table against
// a correct Slug (must pass) and four broken ones (each must be caught).
func Cases() []Case {
	return []Case{
		{Name: "already a slug", Input: "launch", Want: "launch"},
	}
}
