//go:build solution

package tabletests

type Case struct {
	Name  string
	Input string
	Want  string
}

func Cases() []Case {
	return []Case{
		{Name: "already a slug", Input: "launch", Want: "launch"},
		{Name: "lowercases", Input: "Launch", Want: "launch"},
		{Name: "trims", Input: " launch ", Want: "launch"},
		{Name: "joins words", Input: "big launch day", Want: "big-launch-day"},
		{Name: "collapses spaces", Input: "big   launch", Want: "big-launch"},
	}
}
