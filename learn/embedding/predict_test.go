package embedding

import "fmt"

type animal struct{}

func (animal) Sound() string   { return "..." }
func (a animal) Speak() string { return "says " + a.Sound() }

type dog struct{ animal }

func (dog) Sound() string { return "woof" }

func Example_predict() {
	d := dog{}
	fmt.Println(d.Sound())
	fmt.Println(d.Speak())
	// Output:
	// woof
	// says ...
}
