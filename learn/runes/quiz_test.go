package runes_test

import (
	"fmt"
	"unicode/utf8"
)

func Example_lengths() {
	name := "Zoë"
	fmt.Println(len(name), utf8.RuneCountInString(name))
	// Output:
	// 4 3
}

func Example_rangeRunes() {
	for i, r := range "né!" {
		fmt.Println(i, string(r))
	}
	// Output:
	// 0 n
	// 1 é
	// 3 !
}

func Example_indexByte() {
	word := "go"
	fmt.Println(word[0], string(word[0]))
	// Output:
	// 103 g
}
