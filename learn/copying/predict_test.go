package copying

import "fmt"

type team struct {
	Name    string
	Members []string
}

func Example_predict() {
	a := team{Name: "Web", Members: []string{"Ada"}}
	b := a

	b.Name = "API"
	b.Members[0] = "Bob"

	fmt.Println(a.Name, a.Members)
	// Output:
	// Web [Bob]
}
