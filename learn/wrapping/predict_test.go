package wrapping

import (
	"errors"
	"fmt"
)

func Example_predict() {
	base := errors.New("timeout")
	a := fmt.Errorf("sending: %v", base)
	b := fmt.Errorf("sending: %w", base)

	fmt.Println(a.Error() == b.Error())
	fmt.Println(errors.Is(a, base), errors.Is(b, base))
	// Output:
	// true
	// false true
}
