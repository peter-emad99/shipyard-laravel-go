package copying_test

import "fmt"

type Task struct {
	Title string
	Tags  []string
}

func Example_shallowCopy() {
	a := Task{Title: "Ship", Tags: []string{"api"}}
	b := a
	b.Title = "Review"
	b.Tags[0] = "web"
	fmt.Println(a.Title, a.Tags)
	// Output:
	// Ship [web]
}

func Example_rangeValue() {
	tasks := []Task{{Title: "a"}, {Title: "b"}}
	for _, t := range tasks {
		t.Title = "done"
	}
	for i := range tasks {
		tasks[i].Tags = []string{"seen"}
	}
	fmt.Println(tasks[0].Title, tasks[0].Tags)
	// Output:
	// a [seen]
}
