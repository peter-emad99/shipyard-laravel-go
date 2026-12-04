package runes

import "fmt"

func Example_predict() {
	word := "né"

	fmt.Println(len(word), len([]rune(word)))
	for i, character := range word {
		fmt.Println(i, string(character))
	}
	// Output:
	// 3 2
	// 0 n
	// 1 é
}
