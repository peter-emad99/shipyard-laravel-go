//go:build solution

package errs

import (
	"errors"
	"strconv"
)

func Estimate(text string) (int, error) {
	hours, err := strconv.Atoi(text)
	if err != nil {
		return 0, err
	}
	if hours < 1 {
		return 0, errors.New("estimate must be at least 1 hour")
	}
	return hours, nil
}
