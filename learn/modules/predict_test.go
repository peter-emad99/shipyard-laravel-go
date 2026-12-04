package modules

import (
	"fmt"
	"path"
	"sort"
)

func Example_predict() {
	strings := []string{"web", "app"} // a variable can hide a package name
	sort.Strings(strings)
	fmt.Println(strings)

	fmt.Println(path.Base("go.laravel.com/web"), path.Base("example.com/lib/v2"))
	// Output:
	// [app web]
	// web v2
}
