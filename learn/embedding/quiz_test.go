package embedding_test

import "fmt"

type Base struct{ ID int }

func (b Base) Name() string  { return "base" }
func (b Base) Hello() string { return "hello from " + b.Name() }

type Post struct {
	Base
	Title string
}

func (p Post) Name() string { return "post" }

func Example_promoted() {
	p := Post{Base: Base{ID: 7}, Title: "Launch"}
	fmt.Println(p.ID, p.Name(), p.Base.Name())
	// Output:
	// 7 post base
}

func Example_notInheritance() {
	p := Post{}
	fmt.Println(p.Hello())
	// Output:
	// hello from base
}
