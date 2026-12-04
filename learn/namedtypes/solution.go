//go:build solution

package namedtypes

import "fmt"

type Status string

const (
	Todo Status = "todo"
	Done Status = "done"
)

func Parse(text string) (Status, error) {
	switch status := Status(text); status {
	case Todo, Done:
		return status, nil
	default:
		return "", fmt.Errorf("unknown status %q", text)
	}
}

func Describe(value any) string {
	switch v := value.(type) {
	case Status:
		return "status " + string(v)
	case int:
		return fmt.Sprintf("number %d", v)
	default:
		return "unknown"
	}
}
