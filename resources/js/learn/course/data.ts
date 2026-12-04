import type { Part } from './types';

export const data: Part = {
    id: 'data',
    title: 'Data and memory',
    summary: 'What gets copied and what gets shared. Most Go surprises for PHP developers are here.',
    lessons: [
        {
            id: 'structs',
            title: 'Structs',
            question: 'Is this a copy of the struct or the same one?',
            idea: 'A struct is a value made of typed fields. Assigning it copies all of them.',
            why: 'Go separates data from inheritance. A struct says exactly what it holds, and reading the type tells you its size and shape.',
            model: [
                'Think of a struct as a box that holds its fields, not as a reference to an object elsewhere.',
                'Fields you leave out get their zero value. Two structs are equal when all their fields are equal, if every field can be compared.',
                'Tags such as `json:"title"` are text that packages read. A typo in a tag is not a compile error.',
            ],
            php: 'A PHP object variable is a handle, so `$b = $a` shares it. In Go `b := a` makes a second struct.',
            node: 'Objects in JavaScript are shared references. A struct behaves more like a number: assigning copies it.',
            failure: 'A secret field without `json:"-"` is sent to every browser that receives the struct as a prop.',
            example: `task := models.Task{
    Title:  "Ship v1",
    Status: models.StatusTodo,
}               // every other field has its zero value

copy := task
copy.Title = "Other" // task.Title is still "Ship v1"`,
            predictWhy: '`b` is a full copy, so changing it leaves `a` alone. `==` compares every field.',
            ref: {
                path: 'models/user.go',
                anchor: 'type User struct {',
                note: 'Secrets are tagged json:"-" and nullable columns are pointers.',
            },
            check: [
                'Are secrets tagged `json:"-"`?',
                'Are fields set by name, so adding one later can’t shift the others?',
            ],
            task: 'Build a task with defaults, and detect a blank one without naming a field.',
            hints: ['Use a composite literal with field names.', 'Compare with the zero struct: `Task{}`.'],
            quiz: [
                {
                    question: '`b := a`, then `b` changes. What does this print?',
                    example: 'Example_assignmentCopies',
                    options: ['Review Review', 'Ship Review', 'Ship Ship'],
                    answer: 1,
                    why: '`b := a` copies every field. Changing `b` leaves `a` alone. To share one task, use a pointer: `b := &a`.',
                },
                {
                    question: 'Structs whose fields are all comparable can use `==`. What does this print?',
                    example: 'Example_comparison',
                    options: ['true true', 'false true', 'true false', 'compile error'],
                    answer: 0,
                    why: '`==` compares every field. A zero `Task` equals `Task{}`, and positional and named literals build the same value. A struct with a slice or map field can’t use `==` at all.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

type Task struct {
	Title string
	Tags  []string
}

func main() {
	a := Task{Title: "Ship"}
	b := Task{Title: "Ship"}
	fmt.Println(a == b)
}`,
                kind: 'compile',
                error: `invalid operation: a == b (struct containing []string cannot be compared)`,
                meaning:
                    '`==` works on a struct only when every field can be compared. Slices, maps and functions can’t, so neither can a struct that holds one.',
                fixes: [
                    {
                        title: 'Compare what matters',
                        code: `a.Title == b.Title && slices.Equal(a.Tags, b.Tags)`,
                        when: 'When you know which fields define “equal”.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What happens when you assign a struct to another variable?',
                    answer: 'Every field is copied. The two variables are independent, except for slices, maps and pointers inside, which still share their data.',
                },
                {
                    question: 'What is in a struct you create with `Task{}`?',
                    answer: 'Every field at its zero value.',
                },
                {
                    question: 'What are the backtick strings after struct fields?',
                    answer: 'Tags, such as `json:"title"`. Packages like `encoding/json` read them to name or skip fields.',
                },
            ],
            hub: ['auth.register', 'profile.update'],
            reader: true,
            teach: 'Explain what `b := a` does for a struct, and why that differs from PHP objects.',
        },
        {
            id: 'slices',
            title: 'Slices and backing arrays',
            question: 'Does this slice share its array with another one?',
            idea: 'A slice is a small window onto an array: a pointer, a length and a capacity.',
            why: 'Passing a list around should be cheap. Copying the window is fast, but several windows can look at the same array.',
            model: [
                'Length is what you can index now. Capacity is how far the window can grow before it needs a new array.',
                '`append` writes into the same array when there is room. Otherwise it allocates a new one. Always use its result.',
                'Slicing with `a[:2]` copies nothing. Use `slices.Clone` when you need independence.',
            ],
            php: 'PHP arrays copy on write, so a function can’t damage yours by accident. Go slices can.',
            node: '`arr.slice(0, 2)` copies in JavaScript. `a[:2]` in Go does not.',
            diagram: {
                caption: 'A slice is a window onto an array',
                steps: [
                    {
                        code: `ids := []int{1, 2, 3, 4}`,
                        note: 'A slice is a small header: a pointer, a length and a capacity. The numbers live in an array behind it.',
                        columns: [
                            {
                                title: 'Headers',
                                boxes: [
                                    {
                                        name: 'ids',
                                        value: 'ptr → [0], len 4, cap 4',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[1]',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[2]',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[3]',
                                        value: '4',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `middle := ids[1:3]`,
                        note: 'Slicing makes a second header, not a copy. It starts at element 1, has length 2, and its capacity runs to the end of the array: 3.',
                        columns: [
                            {
                                title: 'Headers',
                                boxes: [
                                    {
                                        name: 'ids',
                                        value: 'ptr → [0], len 4, cap 4',
                                        kind: 'pointer',
                                    },
                                    {
                                        name: 'middle',
                                        value: 'ptr → [1], len 2, cap 3',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[1]',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[2]',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[3]',
                                        value: '4',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `middle[0] = 20`,
                        note: 'Writing through `middle` changes the shared array, so `ids[1]` is 20 too.',
                        columns: [
                            {
                                title: 'Headers',
                                boxes: [
                                    {
                                        name: 'ids',
                                        value: 'ptr → [0], len 4, cap 4',
                                        kind: 'pointer',
                                    },
                                    {
                                        name: 'middle',
                                        value: 'ptr → [1], len 2, cap 3',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[1]',
                                        value: '20',
                                        kind: 'running',
                                    },
                                    {
                                        name: '[2]',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[3]',
                                        value: '4',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `middle = append(middle, 99)`,
                        note: 'There is room (capacity 3), so `append` writes into the array’s last slot without copying. `ids` is now [1 20 3 99].',
                        columns: [
                            {
                                title: 'Headers',
                                boxes: [
                                    {
                                        name: 'ids',
                                        value: 'ptr → [0], len 4, cap 4',
                                        kind: 'pointer',
                                    },
                                    {
                                        name: 'middle',
                                        value: 'ptr → [1], len 3, cap 3',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[1]',
                                        value: '20',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[2]',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                    {
                                        name: '[3]',
                                        value: '99',
                                        kind: 'running',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure:
                'A helper removes one id using `append(ids[:i], ids[i+1:]...)`. The caller’s list is silently rearranged.',
            example: `ids := make([]int64, 0, len(rows)) // length 0, room for all
for _, row := range rows {
    ids = append(ids, row.ID)
}`,
            predictWhy:
                '`b` has length 2 and capacity 4, so append has room and writes 99 into the array that `a` also sees.',
            ref: {
                path: 'reports/reports.go',
                anchor: 'func activeProjectIDs(',
                note: 'Length zero plus a known capacity, so append never has to reallocate.',
            },
            check: [
                'Does a function change or keep a slice it was given?',
                'Is the result of `append` assigned?',
                'Must JSON be `[]` rather than `null`? A nil slice encodes as `null`.',
            ],
            task: 'Filter into a new slice, then repair a remove function that damages its input.',
            hints: ['Start with `make([]int, 0, len(numbers))`.', 'Append both halves to a new slice.'],
            quiz: [
                {
                    question: '`middle` is cut from `ids`. What does this print?',
                    example: 'Example_sharedBacking',
                    options: ['[1 2 3 4] 2 2', '[1 20 3 4] 2 3', '[1 20 3 4] 2 2', '[1 2 3 4] 2 3'],
                    answer: 1,
                    why: 'A slice expression doesn’t copy: `middle` looks at elements 1 and 2 of the same array, so writing `middle[0]` changes `ids[1]`. Its capacity runs to the end of the array: 3.',
                },
                {
                    question: 'Two appends to the same slice. What does this print?',
                    example: 'Example_appendSharesRoom',
                    options: ['1 2', '2 2', '1 1', 'panic: index out of range'],
                    answer: 1,
                    why: '`base` has room for a fourth element, so both `append` calls write into the same array without copying. The second overwrites the first, and `a` and `b` see the same value. Append only to a slice you own, and keep the result.',
                },
                {
                    question: 'A slice that was never made. What does this print?',
                    example: 'Example_nilSlice',
                    options: ['true 0\n[7]', 'false 0\n[7]', 'true 0\npanic: assignment to nil slice'],
                    answer: 0,
                    why: 'A nil slice has length 0 and works with `len`, `range` and `append`, which allocates an array when it needs one. (Writing `ids[0] = 7` would panic: there is no element 0.)',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	ids := []int64{4, 8, 15}
	fmt.Println(ids[len(ids)])
}`,
                kind: 'runtime',
                error: `panic: runtime error: index out of range [3] with length 3`,
                meaning:
                    'Indexes run from 0 to `len-1`. Go checks every index at run time and panics instead of reading past the end.',
                fixes: [
                    {
                        title: 'Take the last element',
                        code: `if len(ids) > 0 {
	last := ids[len(ids)-1]
}`,
                        when: 'Check the length first when the slice may be empty.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What three things does a slice hold?',
                    answer: 'A pointer to an array, a length and a capacity.',
                },
                {
                    question: 'Why must you write `items = append(items, x)`?',
                    answer: 'When there is no room, `append` copies into a new, larger array and returns a header pointing at it. The old header still points at the old array.',
                },
                {
                    question: 'Does `s[1:3]` copy elements?',
                    answer: 'No. It is a new header over the same array, so writes through it are visible in the original.',
                },
            ],
            hub: ['reports.throughput', 'tasks.checklist'],
            reader: true,
            teach: 'Draw length, capacity and the backing array for `b := a[:2]`.',
        },
        {
            id: 'maps',
            title: 'Maps',
            question: 'What happens if the key is missing, and who else holds this map?',
            idea: 'A map finds a value by key. Reading a missing key gives the zero value.',
            why: 'Lookups should be fast and simple. The second result, `ok`, tells you when zero means “missing”.',
            model: [
                '`v := m[k]` never fails. `v, ok := m[k]` also tells you whether the key exists.',
                'A nil map can be read but not written. Create it with `make` or a literal.',
                'Loop order is unspecified, and Go deliberately varies it so nobody depends on it. Copying a map variable shares the same map.',
            ],
            php: 'A PHP array is both list and map, and keeps order. Go splits them, and maps have no order.',
            node: 'Like `Map`, but a missing key gives the zero value of the type, not `undefined`.',
            failure:
                'Two requests write to one shared map at the same time. If the runtime notices, it stops the whole process with `fatal error: concurrent map writes`. If it doesn’t, the map is silently corrupted.',
            example: `byDay := make(map[string]int)
byDay["2026-01-05"]++          // missing reads as 0, then adds 1

if count, ok := byDay[day]; ok {
    fmt.Println("recorded", count)
}`,
            predictWhy:
                'Both reads give 0. Only `ok` tells a stored zero from a missing key. Reading a nil map is safe.',
            ref: {
                path: 'rules/attachment_file.go',
                anchor: 'var allowedTextExts',
                note: 'A map[string]bool used as a set: a missing extension reads as false.',
            },
            check: [
                'Does zero mean something different from missing here?',
                'Can two goroutines reach this map?',
                'Does the output depend on map order?',
            ],
            task: 'Count statuses, then remove repeated names while keeping their order.',
            hints: ['`counts[status]++` works for a new key.', 'Use a `map[string]bool` as your “seen” set.'],
            quiz: [
                {
                    question: 'Reading a key that isn’t there. What does this print?',
                    example: 'Example_missingKey',
                    options: ['0 0 false 1', 'panic: key not found', '0 0 false 2', '<nil> 0 false 1'],
                    answer: 0,
                    why: 'Reading a missing key gives the zero value and doesn’t add the key, so the length stays 1. The two-result form `n, ok := m[k]` tells “missing” from “stored zero”.',
                },
                {
                    question: '`alias := labels`, then `alias` changes. What does this print?',
                    example: 'Example_mapsShare',
                    options: ['0', '1 In review', 'panic: assignment to entry in nil map'],
                    answer: 1,
                    why: 'A map variable refers to the map’s data. `alias := labels` copies that reference, so both names change the same map. `maps.Clone` makes a real copy.',
                },
                {
                    question: 'Map iteration order is random. What does `fmt.Println` print?',
                    example: 'Example_printedSorted',
                    options: [
                        'map[todo:3 done:1 review:2]',
                        'map[done:1 review:2 todo:3]',
                        'It changes from run to run',
                    ],
                    answer: 1,
                    why: '`range` over a map really is in random order, but `fmt` sorts the keys when printing. Don’t rely on `range` order: sort the keys with `slices.Sorted(maps.Keys(m))`.',
                },
            ],
            broken: {
                code: `package main

type Count struct{ Open int }

func main() {
	counts := map[string]Count{"ada": {}}
	counts["ada"].Open++
}`,
                kind: 'compile',
                error: `cannot assign to struct field counts["ada"].Open in map`,
                meaning:
                    'A map gives you a copy of a struct value, and you can’t change a field of that copy in place. Go refuses rather than silently losing the change.',
                fixes: [
                    {
                        title: 'Read, change, write back',
                        code: `c := counts["ada"]
c.Open++
counts["ada"] = c`,
                        when: 'For small structs.',
                    },
                    {
                        title: 'Store pointers',
                        code: `counts := map[string]*Count{"ada": {}}
counts["ada"].Open++`,
                        when: 'When values are large or change often.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What do you get when you read a missing key?',
                    answer: 'The value type’s zero value. Use `v, ok := m[k]` to know whether the key was there.',
                },
                {
                    question: 'What happens when you write to a nil map?',
                    answer: 'It panics: `assignment to entry in nil map`. Make it first with `map[K]V{}` or `make`.',
                },
                {
                    question: 'Is map iteration order stable?',
                    answer: 'No, it is deliberately random. Sort the keys when order matters.',
                },
            ],
            hub: ['tasks.attachments'],
            reader: true,
            teach: 'Explain why Go randomizes map order.',
        },
        {
            id: 'runes',
            title: 'Strings, bytes and runes',
            question: 'Is this code counting bytes or characters?',
            idea: 'A string is bytes. A rune is one Unicode code point, and it may need several bytes.',
            why: 'Networks and files deal in bytes. Go shows you the bytes and lets you choose when you need characters.',
            model: [
                '`len(s)` counts bytes, and `s[i]` is one byte.',
                '`range` over a string gives runes, with the byte position of each one.',
                'Use `[]rune(s)` to count or cut by code point. Some visible characters, such as many emoji, use more than one rune.',
            ],
            php: '`len` is `strlen`. Converting to runes is like using the `mb_*` functions.',
            node: 'JavaScript strings count UTF-16 units. Go strings count bytes, usually UTF-8.',
            failure: 'Cutting an Arabic title at byte 160 splits a letter and shows a broken character.',
            example: `text := "café"
len(text)                    // 5 bytes
utf8.RuneCountInString(text) // 4 runes

for _, r := range text {
    fmt.Println(string(r))
}`,
            predictWhy: '`é` takes two bytes here, so the string has 3 bytes and 2 runes.',
            ref: {
                path: 'rules/attachment_file.go',
                anchor: 'sample, err := io.ReadAll',
                lines: 10,
                note: 'Reads bytes, then checks whether they are valid UTF-8 text.',
            },
            check: [
                'Is text cut or measured in bytes by mistake?',
                'Was `string(65)` used where `strconv.Itoa` was meant?',
            ],
            task: 'Cut text by characters, and take the first letter of every word.',
            hints: ['Convert to `[]rune`, cut, and convert back.', '`strings.Fields` splits on any spaces.'],
            quiz: [
                {
                    question: '`ë` is one character. What does this print?',
                    example: 'Example_lengths',
                    options: ['3 3', '4 3', '4 4', '3 4'],
                    answer: 1,
                    why: '`len` counts bytes. `ë` takes two bytes in UTF-8, so the string is 4 bytes but 3 characters.',
                },
                {
                    question: '`range` over a string. What does this print?',
                    example: 'Example_rangeRunes',
                    options: ['0 n\n1 é\n2 !', '0 n\n1 é\n3 !', '0 n\n1 Ã\n2 ©\n3 !'],
                    answer: 1,
                    why: '`range` decodes one rune at a time and gives its byte offset. `é` is two bytes, so `!` starts at byte 3.',
                },
                {
                    question: 'Indexing a string. What does this print?',
                    example: 'Example_indexByte',
                    options: ['g g', '103 g', '103 103'],
                    answer: 1,
                    why: 'Indexing a string gives a byte (`uint8`), which prints as a number. `string(word[0])` turns it back into text, which is only safe for ASCII.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	name := "ada"
	name[0] = 'A'
	fmt.Println(name)
}`,
                kind: 'compile',
                error: `cannot assign to name[0] (neither addressable nor a map index expression)`,
                meaning: 'Strings can’t be changed. Build a new string instead.',
                fixes: [
                    {
                        title: 'Build a new string',
                        code: `name = strings.ToUpper(name[:1]) + name[1:]`,
                        when: 'For ASCII text. For any Unicode text, convert to `[]rune` first.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What does `len("héllo")` return?',
                    answer: '6: the number of bytes. `utf8.RuneCountInString` gives 5 characters.',
                },
                {
                    question: 'What is a rune?',
                    answer: "An `int32` holding one Unicode code point. A single-quoted literal like `'é'` is a rune.",
                },
                {
                    question: 'Why is `s[:10]` risky on user text?',
                    answer: 'It cuts at byte 10, which may be in the middle of a character. Convert to `[]rune` to cut by characters.',
                },
            ],
            hub: ['tasks.attachments'],
            teach: 'Explain the difference between a byte, a rune and a visible character.',
        },
        {
            id: 'pointers',
            title: 'Pointers',
            question: 'Can this be nil, and who else can change what it points to?',
            idea: '`&x` is the address of x, and `*p` is the value at that address.',
            why: 'Copies are safe but sometimes you need to change the original, or to say “there is no value”. A pointer does both.',
            model: [
                'A pointer is a copied address. Two pointers to one variable see the same changes.',
                'A pointer can be `nil`. Reading through nil panics, so check first.',
                'Setting a pointer parameter to a new address only changes the local copy. Change `*p` or `p.Field` instead.',
            ],
            php: 'A `?int` column becomes `*int64`. Changing a struct through a pointer feels like changing a PHP object.',
            node: 'Object references work like pointers you never see. In Go you choose them and they are visible in the type.',
            failure:
                'An unassigned task reaches `*task.AssigneeID`. The request panics in production, but not in tests that always assign someone.',
            example: `if task.AssigneeID != nil {
    notify(*task.AssigneeID)
}

task := models.Task{Title: "Ship"}
model.Create(r, &task) // Create fills in task.ID`,
            predictWhy: '`p` and `q` hold the same address, so `*q = 10` changes `a`. `b` was a copy made earlier.',
            ref: {
                path: 'models/user.go',
                anchor: 'func (u User) AvatarURL() *string {',
                note: 'Checks for nil before reading, and returns nil for “no avatar”.',
            },
            check: [
                'Is each pointer checked before `*p`?',
                'Is this pointer for “optional”, for “change it”, or for neither?',
            ],
            task: 'Handle an optional assignee, then fix a rename that changes nothing.',
            hints: ['`*task.AssigneeID` is only safe after a nil check.', 'Write to `task.Title`.'],
            quiz: [
                {
                    question: 'One function takes a value, the other a pointer. What does this print?',
                    example: 'Example_valueVersusPointer',
                    options: ['Grace Grace', 'Ada Grace', 'Ada Ada'],
                    answer: 1,
                    why: '`rename` changes its own copy. `renamePtr` gets the address of `b` and writes through it.',
                },
                {
                    question: 'Two pointers, one variable. What does this print?',
                    example: 'Example_twoPointers',
                    options: ['1 5 true', '5 5 true', '5 5 false', '1 1 true'],
                    answer: 1,
                    why: '`q := p` copies the address, not the int. Both point at `n`, so writing `*q` changes `n`, and two pointers to the same variable are equal.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

type User struct{ Name string }

func main() {
	var assignee *User
	fmt.Println(assignee.Name)
}`,
                kind: 'runtime',
                error: `panic: runtime error: invalid memory address or nil pointer dereference`,
                meaning:
                    'A pointer’s zero value is nil, and reading a field through nil crashes. Optional values, like the assignee of an unassigned task, are often pointers, so check before using them.',
                fixes: [
                    {
                        title: 'Check for nil',
                        code: `if assignee != nil {
	fmt.Println(assignee.Name)
}`,
                        when: 'Whenever nil is a valid state.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What do `&x` and `*p` mean?',
                    answer: '`&x` is the address of `x`. `*p` is the value at the address in `p`, for reading or writing.',
                },
                {
                    question: 'Why are optional database columns often pointer fields?',
                    answer: 'A pointer can be nil, which stands for SQL NULL. A plain `string` can’t tell NULL from empty.',
                },
                {
                    question: 'When should a function take a pointer?',
                    answer: 'When it must change the caller’s value, or the value is large. Otherwise a value is simpler and can’t be nil.',
                },
            ],
            hub: ['profile.update', 'tasks.edit'],
            reader: true,
            teach: 'Explain “everything is passed by value” when pointers clearly change things.',
        },
        {
            id: 'copying',
            title: 'What is copied and what is shared',
            question: 'When this is assigned or passed, what is copied and what is still shared?',
            idea: 'Assignment copies the top level only. Slices, maps and pointers inside still share.',
            why: 'Go only copies what the variable itself holds. That makes cost predictable, but you must know which fields are windows onto shared data.',
            model: [
                'Numbers, strings, arrays and plain structs copy fully. A string can’t be changed, so sharing its bytes is safe.',
                'Copying a slice, map, pointer, channel or function copies a small header or address, so the data is shared.',
                '`for _, task := range tasks` gives you a copy. Use `tasks[i]` to change the item.',
            ],
            php: 'Like `clone`: a shallow copy whose nested objects are still shared.',
            node: 'Like the spread operator `{...a}`: nested arrays are still the same array.',
            diagram: {
                caption: 'Copying a struct that holds a slice',
                steps: [
                    {
                        code: `a := Task{Title: "Ship", Tags: []string{"api"}}`,
                        note: '`a` holds a string and a slice header. The tag itself lives in an array behind the header.',
                        columns: [
                            {
                                title: 'a',
                                boxes: [
                                    {
                                        name: 'Title',
                                        value: '"Ship"',
                                        kind: 'value',
                                    },
                                    {
                                        name: 'Tags',
                                        value: 'ptr → array',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '"api"',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `b := a`,
                        note: 'Assignment copies both fields. `b.Tags` is a copy of the header, so it points at the same array.',
                        columns: [
                            {
                                title: 'a',
                                boxes: [
                                    {
                                        name: 'Title',
                                        value: '"Ship"',
                                        kind: 'value',
                                    },
                                    {
                                        name: 'Tags',
                                        value: 'ptr → array',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'b',
                                boxes: [
                                    {
                                        name: 'Title',
                                        value: '"Ship"',
                                        kind: 'value',
                                    },
                                    {
                                        name: 'Tags',
                                        value: 'ptr → array',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '"api"',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `b.Title = "Review"
b.Tags[0] = "web"`,
                        note: '`b.Title` is `b`’s own. `b.Tags[0]` writes into the shared array, so `a` sees "web" too.',
                        columns: [
                            {
                                title: 'a',
                                boxes: [
                                    {
                                        name: 'Title',
                                        value: '"Ship"',
                                        kind: 'value',
                                    },
                                    {
                                        name: 'Tags',
                                        value: 'ptr → array',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'b',
                                boxes: [
                                    {
                                        name: 'Title',
                                        value: '"Review"',
                                        kind: 'running',
                                    },
                                    {
                                        name: 'Tags',
                                        value: 'ptr → array',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                            {
                                title: 'Array',
                                boxes: [
                                    {
                                        name: '[0]',
                                        value: '"web"',
                                        kind: 'running',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure: 'A cached settings struct is “copied” for one user. Changing its map changes it for everyone.',
            example: `for i := range tasks {
    tasks[i].Done = true // the real item
}

clone := board
clone.Tasks = slices.Clone(board.Tasks) // now independent`,
            predictWhy: 'The name is copied. The slice header is copied too, but it points at the same members.',
            ref: {
                path: 'actions/tasks.go',
                anchor: 'func DuplicateTask(',
                note: 'model.Replicate copies a task, then the checklist rows are built fresh.',
            },
            check: ['Does a loop change its own copy?', 'After copying, which fields are still shared?'],
            task: 'Fix a loop that changes copies, and write a clone that shares nothing.',
            hints: ['Loop with the index.', '`slices.Clone` works here because each Task holds only plain values.'],
            quiz: [
                {
                    question: '`b` is a copy of `a`. What does this print?',
                    example: 'Example_shallowCopy',
                    options: ['Ship [api]', 'Review [web]', 'Ship [web]'],
                    answer: 2,
                    why: '`b := a` copies the fields. `Title` is a string, so `b` has its own. `Tags` is a slice header that still points at the same array, so `b.Tags[0] = "web"` changes `a.Tags` too.',
                },
                {
                    question: 'Two loops over the same tasks. What does this print?',
                    example: 'Example_rangeValue',
                    options: ['done [seen]', 'a [seen]', 'a []', 'done []'],
                    answer: 1,
                    why: 'In `for _, t := range`, `t` is a copy, so setting `t.Title` is lost. `tasks[i]` changes the element itself.',
                },
            ],
            recall: [
                {
                    question: 'What does assignment copy?',
                    answer: 'The value itself, one level deep. Strings, numbers and struct fields are copied; slices, maps, channels and pointers inside still refer to the same data.',
                },
                {
                    question: 'Why doesn’t `for _, t := range tasks { t.Done = true }` work?',
                    answer: '`t` is a copy of each element. Use `for i := range tasks { tasks[i].Done = true }`.',
                },
                {
                    question: 'How do you copy a slice so the copy shares nothing?',
                    answer: '`slices.Clone(s)` copies the elements. If the elements hold slices or pointers, those must be cloned too.',
                },
            ],
            hub: ['tasks.copy'],
            reader: true,
            teach: 'For a struct with an int, a string, a slice and a pointer, say what `b := a` shares.',
        },
    ],
};
