package structs_test

import "fmt"

type Task struct {
	Title    string
	Estimate int
}

func Example_assignmentCopies() {
	a := Task{Title: "Ship"}
	b := a
	b.Title = "Review"
	fmt.Println(a.Title, b.Title)
	// Output:
	// Ship Review
}

func Example_comparison() {
	var blank Task
	fmt.Println(blank == Task{}, Task{"Ship", 3} == Task{Title: "Ship", Estimate: 3})
	// Output:
	// true true
}
