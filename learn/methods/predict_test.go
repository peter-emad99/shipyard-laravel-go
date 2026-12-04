package methods

import "fmt"

type counter struct{ n int }

func (c counter) addToCopy() { c.n++ }
func (c *counter) add()      { c.n++ }

func Example_predict() {
	c := counter{}
	c.addToCopy()
	fmt.Println(c.n)

	c.add()
	fmt.Println(c.n)
	// Output:
	// 0
	// 1
}
