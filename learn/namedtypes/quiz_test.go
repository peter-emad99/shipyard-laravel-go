package namedtypes_test

import "fmt"

func describe(v any) string {
	switch v := v.(type) {
	case nil:
		return "nothing"
	case int:
		return fmt.Sprint("int ", v+1)
	case string, fmt.Stringer:
		return fmt.Sprintf("text %v", v)
	default:
		return fmt.Sprintf("other %T", v)
	}
}

func Example_typeSwitch() {
	fmt.Println(describe(41))
	fmt.Println(describe("hi"))
	fmt.Println(describe(nil))
	fmt.Println(describe(1.5))
	// Output:
	// int 42
	// text hi
	// nothing
	// other float64
}

type Minutes int

func (m Minutes) String() string { return fmt.Sprintf("%dm", int(m)) }

func Example_conversion() {
	raw := 90
	m := Minutes(raw)
	fmt.Println(m, int(m)+1)
	// Output:
	// 90m 91
}
