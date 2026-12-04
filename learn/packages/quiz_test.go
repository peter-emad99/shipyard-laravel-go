package packages_test

import (
	"encoding/json"
	"fmt"
)

type Member struct {
	Name  string `json:"name"`
	email string
	Role  string
}

func Example_exportedFields() {
	out, _ := json.Marshal(Member{Name: "Ada", email: "ada@example.com", Role: "owner"})
	fmt.Println(string(out))
	// Output:
	// {"name":"Ada","Role":"owner"}
}
