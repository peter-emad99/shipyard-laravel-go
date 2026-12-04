//go:build !solution

package namedtypes

type Status string

const (
	Todo Status = "todo"
	Done Status = "done"
)

// Parse turns text into a Status, and returns an error for anything unknown.
func Parse(text string) (Status, error) {
	return "", nil
}

// Describe uses a type switch:
// a Status is "status done", an int is "number 3", anything else is "unknown".
func Describe(value any) string {
	return ""
}
