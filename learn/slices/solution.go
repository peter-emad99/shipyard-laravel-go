//go:build solution

package slices

func Positive(numbers []int) []int {
	result := make([]int, 0, len(numbers))
	for _, n := range numbers {
		if n > 0 {
			result = append(result, n)
		}
	}
	return result
}

func RemoveAt(ids []int, i int) []int {
	result := make([]int, 0, len(ids)-1)
	result = append(result, ids[:i]...)
	return append(result, ids[i+1:]...)
}
