package pointers_test

import "fmt"

type User struct{ Name string }

func rename(u User, name string)     { u.Name = name }
func renamePtr(u *User, name string) { u.Name = name }

func Example_valueVersusPointer() {
	a := User{Name: "Ada"}
	b := User{Name: "Ada"}
	rename(a, "Grace")
	renamePtr(&b, "Grace")
	fmt.Println(a.Name, b.Name)
	// Output:
	// Ada Grace
}

func Example_twoPointers() {
	n := 1
	p := &n
	q := p
	*q = 5
	fmt.Println(n, *p, p == q)
	// Output:
	// 5 5 true
}
