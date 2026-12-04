package errs_test

import (
	"errors"
	"fmt"
	"strconv"
)

var ErrArchived = errors.New("project is archived")

func Example_sentinels() {
	fmt.Println(errors.New("x") == errors.New("x"), ErrArchived == ErrArchived)
	// Output:
	// false true
}

func Example_valueAndError() {
	n, err := strconv.Atoi("12a")
	fmt.Println(n)
	fmt.Println(err)
	// Output:
	// 0
	// strconv.Atoi: parsing "12a": invalid syntax
}
