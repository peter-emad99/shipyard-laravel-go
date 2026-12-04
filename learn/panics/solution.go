//go:build solution

package panics

import "fmt"

func Protect(fn func() error) (err error) {
	defer func() {
		if value := recover(); value != nil {
			err = fmt.Errorf("recovered: %v", value)
		}
	}()
	return fn()
}

func First(names []string) string {
	if len(names) == 0 {
		return ""
	}
	return names[0]
}
