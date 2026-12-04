package packages_test

import (
	"encoding/json"
	"fmt"
)

type account struct {
	Name  string
	token string
}

func Example_predict() {
	a := account{Name: "Ada", token: "secret"}

	raw, _ := json.Marshal(a)

	fmt.Println(a.token)
	fmt.Println(string(raw))
	// Output:
	// secret
	// {"Name":"Ada"}
}
