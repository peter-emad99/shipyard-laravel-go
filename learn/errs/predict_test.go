package errs

import (
	"fmt"
	"strconv"
)

func Example_predict() {
	hours, _ := strconv.Atoi("eight")
	fmt.Println("booked", hours, "hours")
	// Output:
	// booked 0 hours
}
