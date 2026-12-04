package methods_test

import "fmt"

type Counter struct{ n int }

func (c Counter) IncCopy() { c.n++ }
func (c *Counter) Inc()    { c.n++ }
func (c Counter) Show()    { fmt.Println("count:", c.n) }

func Example_receivers() {
	var c Counter
	c.IncCopy()
	fmt.Println(c.n)
	c.Inc()
	fmt.Println(c.n)
	// Output:
	// 0
	// 1
}

func Example_methodValue() {
	c := Counter{n: 1}
	show := c.Show
	c.n = 5
	show()
	// Output:
	// count: 1
}
