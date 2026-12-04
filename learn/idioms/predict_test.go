package idioms

import (
	"fmt"
	"strings"
)

func Example_predict() {
	var b strings.Builder // ready to use: no constructor needed
	b.WriteString("ship")
	b.WriteString("yard")

	var counts map[string]int // nil map: reading is fine
	fmt.Println(b.String(), counts["open"], len(counts))
	// Output:
	// shipyard 0 0
}
