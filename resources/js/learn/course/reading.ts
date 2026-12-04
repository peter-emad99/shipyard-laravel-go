import type { Part } from './types';

export const reading: Part = {
    id: 'reading',
    title: 'Reading Go',
    summary: 'The words and shapes on every line: syntax, packages and modules, variables, functions and control flow.',
    lessons: [
        {
            id: 'syntax',
            title: 'Read any line',
            question: 'What is each piece of this line called, and what does it do?',
            idea: 'Go has 25 keywords and a dozen symbols. Name them and you can read any line, even before you know what the code is for.',
            why: 'Go was designed to be read more than written: one loop keyword, one formatting style, very little hidden behavior. Reading Go is mostly recognizing a small set of shapes.',
            model: [
                'The name comes before the type: `id int64` reads “id is an int64”. A function reads left to right: `func Find(id int64) (Task, error)`.',
                'Every top-level declaration starts with its keyword: `package`, `import`, `type`, `func`, `var`, `const`. Inside a function you will mostly see `:=`.',
                'Braces are required, and `{` stays on the same line. The compiler adds a semicolon at the end of a line that could end a statement, so a `{` on the next line breaks the code.',
                'Read a signature in four looks: the receiver (whose method is it?), the name (capital means exported), the parameters, then the results (is there an `error`?).',
                'Symbols carry meaning: `&` takes an address, `*` follows one, `<-` moves a value through a channel, `...` spreads, `[T any]` is a type parameter, `_` throws a value away.',
                'When a line is unclear, open the **Syntax decoder** tab on the course page and search for the symbol.',
            ],
            php: 'No `$`, no `->`, no `;` at line ends, no `new`, no `class`. Types come after names, and the dot is used both for packages (`strings.ToLower`) and fields (`task.Title`).',
            node: 'Like TypeScript without the colon: `id: number` becomes `id int64`. No `class`, no `this`, no `=>`, no `async`. Braces on the same line are mandatory, not a style choice.',
            compare: [
                {
                    topic: 'Declare',
                    php: '`$total = 0;`',
                    js: '`let total = 0`',
                    go: '`total := 0` (or `var total int`)',
                },
                {
                    topic: 'Function',
                    php: '`function find(int $id): ?Task`',
                    js: '`function find(id: number): Task | null`',
                    go: '`func find(id int64) (Task, error)`',
                },
                {
                    topic: 'Method',
                    php: '`public function isDone(): bool` inside the class',
                    js: '`isDone(): boolean` inside the class',
                    go: '`func (t Task) IsDone() bool`, declared outside the type',
                },
                {
                    topic: 'New value',
                    php: '`new Task(title: "Ship")`',
                    js: '`{ title: "Ship" }`',
                    go: '`Task{Title: "Ship"}`, or `&Task{...}` for a pointer',
                },
                {
                    topic: 'Public',
                    php: '`public` keyword',
                    js: '`export` keyword',
                    go: 'a capital first letter: `Title`, `Store`',
                },
                {
                    topic: 'Nothing',
                    php: '`null`',
                    js: '`null` / `undefined`',
                    go: '`nil`, for pointers, slices, maps, channels, functions and interfaces only',
                },
            ],
            diagram: {
                caption: 'Reading a signature in four looks',
                steps: [
                    {
                        code: 'func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error)',
                        note: 'First, the receiver in parentheses before the name. This is a method on `Project`, and `p` is a copy, so it can’t change the project.',
                        columns: [
                            {
                                title: 'Look at',
                                boxes: [{ name: '(p Project)', value: 'method on a copy of Project', kind: 'value' }],
                            },
                        ],
                    },
                    {
                        code: 'func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error)',
                        note: 'Then the name. A capital `R` means other packages can call it.',
                        columns: [
                            { title: 'Look at', boxes: [{ name: 'RoleOf', value: 'exported', kind: 'running' }] },
                        ],
                    },
                    {
                        code: 'func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error)',
                        note: 'Then the parameters. `ctx` comes first by convention and carries cancellation. `*User` is a pointer: the same user, not a copy.',
                        columns: [
                            {
                                title: 'Look at',
                                boxes: [
                                    { name: 'ctx context.Context', value: 'can be cancelled', kind: 'value' },
                                    { name: 'user *User', value: 'an address', kind: 'pointer' },
                                ],
                            },
                        ],
                    },
                    {
                        code: 'func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error)',
                        note: 'Last, the results. Three of them: the answer, whether there is one, and whether the lookup failed. A final `error` means you must check it.',
                        columns: [
                            {
                                title: 'Look at',
                                boxes: [
                                    { name: 'MemberRole', value: 'the role', kind: 'value' },
                                    { name: 'bool', value: 'false: not a member', kind: 'value' },
                                    { name: 'error', value: 'the query broke', kind: 'gone' },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure:
                'An AI writes `func (c Checklist) Add(item string)`. You read it as “adds an item” and approve it. The value receiver means it adds to a copy, and items vanish without an error.',
            example: `package models                        // this file belongs to package models

import "strings"                      // packages this file uses

type Priority string                  // a new type built on string

const PriorityHigh Priority = "high"  // a typed constant

// Parse is exported (capital P). It returns the value and whether it was valid.
func Parse(text string) (Priority, bool) {
    p := Priority(strings.ToLower(text)) // := creates; Priority(...) converts
    switch p {
    case PriorityHigh, "low":            // no fall through, no break
        return p, true
    }
    return "", false                     // several results, in order
}`,
            predictWhy:
                'All right-hand values are computed before any assignment, so `a` gets 2 and `b` gets `1+2`. `iota` counts the lines of a `const` block from zero, and a line with no value repeats the one above.',
            quiz: [
                {
                    question:
                        'What does this print? `continue outer` and `break outer` name the loop they jump out of.',
                    example: 'Example_labels',
                    options: ['0 0\n1 0', '0 0\n1 0\n2 0', '0 0\n0 1\n1 0\n1 1', '0 0'],
                    answer: 0,
                    why: 'For `j == 1`, `continue outer` skips straight to the next `i`. When `i` reaches 2, `break outer` leaves both loops before printing.',
                },
                {
                    question: 'Go’s `switch` doesn’t fall through, unless you ask. What does this print?',
                    example: 'Example_fallthrough',
                    options: ['one', 'one\ntwo', 'one\ntwo\nthree', 'two'],
                    answer: 1,
                    why: '`fallthrough` runs the next case’s body without checking it, exactly once. Case 3 is not reached.',
                },
                {
                    question: 'Conversions look like function calls. What does this print?',
                    example: 'Example_conversions',
                    options: ['4 A 65', '4 65 65', 'done A 65', '4 A A'],
                    answer: 0,
                    why: '`Status` is built on `string`, so `len` counts its 4 bytes. `string(rune(65))` is the character with code 65, `A`. To get the text `"65"`, format the number with `fmt.Sprint` or `strconv.Itoa`.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main()
{
	fmt.Println("hello")
}`,
                kind: 'compile',
                error: `syntax error: unexpected semicolon or newline before {`,
                meaning:
                    'The compiler put a semicolon after `func main()`, because a line ending in `)` can end a statement. The `{` on the next line then has nothing to belong to. This is why every Go file puts `{` on the same line.',
                fixes: [
                    {
                        title: 'Move the brace up',
                        code: 'func main() {\n\tfmt.Println("hello")\n}',
                        when: 'Always. `gofmt` does it for you on save.',
                    },
                ],
            },
            ref: {
                path: 'models/project.go',
                anchor: 'func (p Project) RoleOf(',
                note: 'Receiver, exported name, context first, pointer parameter, three results.',
            },
            check: [
                'Can you name every symbol on this line?',
                'Is the receiver a value or a pointer, and does the method try to change it?',
                'Does the function return an `error`, and is every caller checking it?',
            ],
            recall: [
                {
                    question:
                        'What do you know about `func (t *Task) Complete(ctx context.Context) error` before reading its body?',
                    answer: 'It is an exported method on `Task`; the pointer receiver means it may change the task; it can be cancelled through `ctx`; it can fail, so callers must check the error.',
                },
                {
                    question: 'Why must `{` stay on the same line as `if`, `for` or `func`?',
                    answer: 'Go adds a semicolon at the end of a line that could end a statement. A `{` on the next line would follow that semicolon and mean something else, or nothing.',
                },
                {
                    question: 'What is the difference between `x := 1` and `x = 1`?',
                    answer: '`:=` declares a new variable and infers its type; `=` assigns to a variable that already exists.',
                },
            ],
            change: {
                title: 'Read a real handler aloud',
                steps: [
                    'Open `handlers/tasks/tasks.go` and find `func Update(`.',
                    'For each line, say what kind of statement it is and name every symbol.',
                    'Check anything you’re unsure of in the Syntax decoder tab, or with Learning mode’s code drawer.',
                ],
            },
            hub: ['app.bootstrap', 'projects.policy'],
            teach: 'Using `RoleOf`, explain the four looks at a Go signature.',
            reader: true,
        },
        {
            id: 'packages',
            title: 'Packages and exported names',
            question: 'Which package does this name come from, and can other packages use it?',
            idea: 'A folder is a package, and a capital letter makes a name visible outside it.',
            why: 'Go has no classes to hide things in. The package is the boundary, so you decide what other folders may use by how you spell its name.',
            model: [
                'Every `.go` file in a folder shares one package. They see each other’s names without importing anything. (One exception: test files may use a separate `name_test` package to test from the outside.)',
                'An import brings in a package, not a single name. You always write the package first: `models.Task`, `strings.TrimSpace`.',
                'Packages can’t import each other in a circle. If two packages need each other, a third should hold what they share.',
            ],
            php: 'Like a namespace, but privacy works per package. There is no `public`, `private` or `protected`, and no autoloading.',
            node: 'Like a folder of modules where the capital letter is the `export` keyword. Circular imports are a compile error.',
            failure:
                'A field spelled `title` instead of `Title` is invisible to `encoding/json`. Your API returns `{}` with no error.',
            example: `package support

type RecentProject struct {     // exported: other packages can use it
    Name string \`json:"name"\` // exported: JSON can read it
}

func normalize(s string) string { // private to package support
    return strings.ToLower(s)
}`,
            predictWhy:
                'Code in the same package can read `token`. `encoding/json` is another package, so it only sees the exported `Name`.',
            ref: {
                path: 'support/recent.go',
                anchor: 'package support',
                lines: 33,
                note: 'A small package: one exported type and two exported functions.',
            },
            check: ['Does this name really need to be exported?', 'Does the package name make the call read well?'],
            task: 'The test is in another package, so `go test` can’t even build. Make the function visible.',
            hints: ['Read the compiler error: which name is undefined?', 'Change one letter.'],
            quiz: [
                {
                    question: '`encoding/json` lives in another package. What does it write?',
                    example: 'Example_exportedFields',
                    options: [
                        '{"name":"Ada","email":"ada@example.com","Role":"owner"}',
                        '{"name":"Ada","Role":"owner"}',
                        '{"Name":"Ada","Role":"owner"}',
                        '{}',
                    ],
                    answer: 1,
                    why: '`email` starts with a lowercase letter, so only its own package can see it, and `encoding/json` skips it without an error. The tag renames `Name` to `name`; `Role` has no tag, so its Go name is used.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"strings"
)

func main() {
	fmt.Println(strings.toUpper("go"))
}`,
                kind: 'compile',
                error: `undefined: strings.toUpper (but have ToUpper)`,
                meaning:
                    'Only names that start with a capital letter leave their package. The compiler even suggests the exported name it found.',
                fixes: [
                    {
                        title: 'Use the exported name',
                        code: `strings.ToUpper("go")`,
                        when: 'Always: lowercase names are private to their package.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What makes a name visible to other packages?',
                    answer: 'A capital first letter: `Title`, `Store`. Lowercase names are private to the package, which is the whole folder.',
                },
                {
                    question: 'Do two files in the same folder need to import each other?',
                    answer: 'No. All files in a folder are one package and see each other’s names, private ones included.',
                },
                {
                    question: 'Why does `encoding/json` ignore a field called `title`?',
                    answer: 'It is another package, so it can only see exported fields. Rename it `Title` and add a tag `json:"title"`.',
                },
            ],
            hub: ['layout.shared', 'app.bootstrap'],
            reader: true,
            teach: 'Explain why Go puts privacy at the package and not at the type.',
        },
        {
            id: 'modules',
            title: 'Modules, imports and the go tool',
            question:
                'Where does this import come from: the standard library, this module, or a dependency? And which version?',
            idea: 'A module is a versioned tree of packages with a `go.mod` file at its root. An import path is the module path followed by a folder.',
            why: 'Go builds from source and records exact versions, so a build today and a build next year use the same code. There is no autoloader: the compiler finds every package from its import path.',
            model: [
                '`go.mod` names the module (`module app`), the Go version, and the modules it requires, each at one exact version. `go.sum` stores a hash of every downloaded module, so a changed download is rejected.',
                'An import path names a folder: `app/handlers/tasks` is the `handlers/tasks` folder of module `app`; `go.laravel.com/web` is the `web` folder of module `go.laravel.com`.',
                'You refer to an imported package by its name, from its `package` line. That is usually the last part of the path. You can rename an import: `appmw "app/middleware"`.',
                'Paths whose first part has no dot are the standard library: `fmt`, `context`, `net/http`.',
                'A folder called `internal` can only be imported by code inside the folder that contains it. Libraries use it to hide packages.',
                'From major version 2, the version is part of the path (`example.com/lib/v2`), so two major versions can live in one program.',
                'One `go` command is the whole toolchain: `go build`, `go run .`, `go test ./...`, `go vet`, `gofmt`, `go mod tidy`, `go get pkg@version`, `go doc`. `./...` means “this folder and everything below it”.',
            ],
            php: '`go.mod` plays the role of `composer.json`, and `go.sum` the hashes in `composer.lock`. There is no autoloader and no PSR-4 mapping: the import path is the location. There is no `vendor/` by default; modules live in a shared, read-only cache.',
            node: '`go.mod` is like `package.json`, but every requirement is one exact minimum version, not a range. `go.sum` is like the integrity hashes in `package-lock.json`. There is no `node_modules` folder per project.',
            compare: [
                { topic: 'Manifest', php: '`composer.json`', js: '`package.json`', go: '`go.mod`' },
                {
                    topic: 'Integrity',
                    php: '`composer.lock`',
                    js: '`package-lock.json`',
                    go: '`go.sum` (hashes); versions are already exact in `go.mod`',
                },
                {
                    topic: 'Add a package',
                    php: '`composer require vendor/pkg`',
                    js: '`npm install pkg`',
                    go: '`go get example.com/pkg@v1.2.3`, or just import it and run `go mod tidy`',
                },
                {
                    topic: 'Find code',
                    php: 'Autoloader maps namespaces to files',
                    js: 'Resolves `node_modules` folders',
                    go: 'The import path is the folder; the compiler reads it directly',
                },
                {
                    topic: 'Hide code',
                    php: 'Convention (`@internal`)',
                    js: '`exports` field in package.json',
                    go: 'An `internal/` folder, enforced by the compiler',
                },
                {
                    topic: 'Run',
                    php: '`php artisan serve`',
                    js: '`node server.js`',
                    go: '`go run .` to compile and run; `go build` for a binary',
                },
            ],
            failure:
                'Someone copies a snippet that imports `golang.org/x/exp/slices` while the code already uses the standard `slices`. Both compile, the module gains a dependency nobody needed, and two packages named `slices` now confuse every reader.',
            example: `// go.mod
module app

go 1.27

require go.laravel.com v0.1.0

// routes/web.go
import (
    "go.laravel.com/web"      // module go.laravel.com, folder web, package web
    appmw "app/middleware"    // this module; renamed, because go.laravel.com/middleware is imported too
    "app/handlers/tasks"      // this module, folder handlers/tasks, package tasks
)`,
            predictWhy:
                'A variable may take a package’s name, like `strings`. While it is in scope, `strings.ToUpper` would no longer mean the package, which is legal but confusing. `path.Base` shows the last part of an import path: for `example.com/lib/v2` it is `v2`, yet the package inside is still called `lib`. The `package` line decides the name you type.',
            broken: {
                code: `package main

func main() {
	fmt.Println(strings.ToUpper("go"))
}`,
                kind: 'compile',
                error: `undefined: fmt
undefined: strings`,
                meaning:
                    'Nothing is loaded automatically, not even the standard library. Each file imports exactly the packages it uses, and an import nobody uses is also an error.',
                fixes: [
                    {
                        title: 'Import them',
                        code: 'import (\n\t"fmt"\n\t"strings"\n)',
                        when: 'Always. Editors run `goimports` on save, which adds and removes imports for you.',
                    },
                ],
            },
            ref: {
                path: 'go.mod',
                anchor: 'module app',
                lines: 7,
                note: 'This module is called app, needs Go 1.27, and requires go.laravel.com at exactly v0.1.0.',
            },
            check: [
                'Is each new dependency really needed, or does the standard library already do it?',
                'Did `go.mod` and `go.sum` change together in the diff?',
                'Is a renamed import renamed for a reason, such as two packages with the same name?',
            ],
            recall: [
                {
                    question: 'How does Go find the code for `import "app/handlers/tasks"`?',
                    answer: '`app` is this module’s path from `go.mod`, so it reads the `handlers/tasks` folder of this module. No autoloader is involved.',
                },
                {
                    question: 'What is `go.sum` for?',
                    answer: 'It holds hashes of the exact module versions used, so every build checks it downloaded the same code.',
                },
                {
                    question: 'What does `go test ./...` mean?',
                    answer: 'Test the package in this folder and every package in the folders below it.',
                },
            ],
            change: {
                title: 'Ask the tool where code lives',
                steps: [
                    'Run `go list -m all` to see every module in the build, with its version.',
                    "Run `go list -f '{{.Dir}}' go.laravel.com/web` to see the folder the framework’s `web` package is read from.",
                    'Run `go doc go.laravel.com/web Request.Validate` to read its documentation in the terminal.',
                ],
            },
            hub: ['app.bootstrap'],
            teach: 'Explain how `app/handlers/tasks` and `go.laravel.com/web` are found without an autoloader.',
            reader: true,
        },
        {
            id: 'variables',
            title: 'Variables, scope and zero values',
            question: 'Is this line creating a new variable or changing one that exists?',
            idea: '`:=` creates a variable, `=` changes one, and every variable starts with a zero value.',
            why: 'Nothing is ever “undefined”. Go gives each variable a known starting value so reading one is always safe.',
            model: [
                'Each pair of braces is a scope. A `:=` inside it can create a new variable that hides the outer one. This is called shadowing.',
                'The zero values are `0`, `""`, `false`, and `nil` for pointers, slices, maps, channels, functions and interfaces.',
                'Zero doesn’t always mean ready to use. Appending to a nil slice works, but writing to a nil map panics.',
            ],
            php: 'PHP variables last for the whole function. Go variables end at the closing brace.',
            node: '`:=` is closest to `let`, with the same block scope. There is no `undefined`.',
            failure:
                'Someone writes `user, err := load()` inside an `if`. The outer `user` stays empty and the code saves a blank record.',
            example: `priority := "medium"          // create
if requested != "" {
    priority = requested      // change the outer one
}

var total int                 // zero value: 0
var assignee *int64           // zero value: nil`,
            predictWhy:
                'The inner `count := 2` is a different variable. A string starts as `""` and a slice starts as `nil`.',
            ref: {
                path: 'handlers/projecttasks/projecttasks.go',
                anchor: 'status := models.TaskStatus(form.Status)',
                lines: 8,
                note: 'Created with := and then changed with = inside the if.',
            },
            check: [
                'Is there a `:=` inside a block that should be `=`?',
                'Is the zero value a valid answer here, or does it hide a missing one?',
            ],
            task: 'Both functions compile and are wrong. One shadows a variable, the other divides whole numbers too early.',
            hints: [
                'Search for a second `:=` with the same name.',
                'In whole numbers, `3 / 4` is `0`. Multiply first.',
            ],
            quiz: [
                {
                    question: 'The inner `:=` looks like an assignment. What does this print?',
                    example: 'Example_shadowing',
                    options: ['done', 'open', 'compile error: no new variables'],
                    answer: 1,
                    why: 'Inside the `if` block, `:=` declares a second `status` that hides the outer one until the block ends. The outer variable never changes. (Without `_ = status` the compiler would reject the unused inner variable.)',
                },
                {
                    question: 'Nothing is assigned. What does each variable hold?',
                    example: 'Example_zeroValues',
                    options: [
                        '0 "" <nil> false true',
                        '0 <nil> <nil> false true',
                        '0 "" <nil> false false',
                        'compile error: used before assignment',
                    ],
                    answer: 0,
                    why: 'Every variable starts at its type’s zero value: 0, the empty string, nil, false. A nil slice is still usable: its length is 0 and `append` works.',
                },
                {
                    question: 'Progress as a percentage. What does this print?',
                    example: 'Example_division',
                    options: ['75 75', '0 75', '0.75 75', '0 0.75'],
                    answer: 1,
                    why: '`done/total` divides two ints, so 3/4 is 0 before the multiplication. Convert first: `float64(done)/float64(total)`. Go never converts number types for you.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	total := 0
	for _, n := range []int{1, 2, 3} {
		total := total + n
	}
	fmt.Println(total)
}`,
                kind: 'compile',
                error: `declared and not used: total`,
                meaning:
                    '`total := total + n` inside the loop declares a new `total` that hides the outer one, so the outer total never changes. The compiler catches it here only because the inner variable is never read. If it were read, this would compile and print 0.',
                fixes: [
                    {
                        title: 'Assign instead of declaring',
                        code: `total += n`,
                        when: 'When you mean to change a variable that already exists.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What is the difference between `x := 1` and `x = 1`?',
                    answer: '`:=` declares a new variable in the current block and infers its type. `=` changes a variable that already exists.',
                },
                {
                    question: 'What is a zero value?',
                    answer: 'The value a variable has before you assign one: 0, `""`, `false`, or `nil` for pointers, slices, maps, channels, functions and interfaces.',
                },
                {
                    question: 'What is shadowing?',
                    answer: 'Declaring a variable with the same name in an inner block. The inner one hides the outer one until the block ends.',
                },
            ],
            hub: ['projects.new-task'],
            reader: true,
            teach: 'Explain shadowing to someone who only knows PHP.',
        },
        {
            id: 'functions',
            title: 'Functions and multiple results',
            question: 'What does this function give back, and which result says it failed?',
            idea: 'A function can return several values, and every argument is passed as a copy.',
            why: 'Returning `(value, error)` or `(value, ok)` puts success and failure in the signature, so the caller can’t miss that both exist.',
            model: [
                'Read a signature left to right: name, inputs, outputs. `func Find(id int64) (Task, error)`.',
                'Changing a parameter changes the function’s own copy. A copied pointer still points at the same value, which is why pointers can change it.',
                '`...int` accepts any number of arguments, and inside the function it is a slice.',
            ],
            php: 'Instead of returning an array and unpacking it, Go really returns several typed values. There are no default or named arguments.',
            node: 'Instead of returning an object to destructure, results are separate values. Unused ones go to `_`.',
            failure:
                'A caller writes `task, _ := Find(id)`. When Find fails, the empty task continues as if it were real.',
            example: `func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error)

role, ok, err := project.RoleOf(ctx, user)
// err: the lookup broke
// ok:  false means "not a member", which is a normal answer`,
            predictWhy: '`addOne` received a copy of `n`, so the original is still 1. `_` drops the second result.',
            ref: {
                path: 'models/project.go',
                anchor: 'func (p Project) RoleOf(',
                note: 'Three results, because “not a member” and “the query failed” are different answers.',
            },
            check: [
                'Is any result dropped with `_`, and is that safe?',
                'Do the parameters have distinct types, or could a caller swap two strings?',
            ],
            task: 'Write one function with three results and one that takes any number of arguments.',
            hints: ['`strings.Cut` returns before, after and found.', 'Loop over the variadic parameter with `range`.'],
            quiz: [
                {
                    question: '`double` multiplies its argument. What does this print?',
                    example: 'Example_argumentsAreCopies',
                    options: ['6', '3', 'compile error'],
                    answer: 1,
                    why: '`double` gets its own copy of `n`. To change the caller’s variable, pass `&n` and write `*n *= 2`, or return the new value.',
                },
                {
                    question: '`...int` accepts any number of ints. What does this print?',
                    example: 'Example_variadic',
                    options: ['0 9 6', 'compile error: sum() needs an argument', '0 9 [1 2 3]'],
                    answer: 0,
                    why: 'With no arguments, `numbers` is an empty slice, so the sum is 0. `ids...` passes an existing slice as the arguments.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"strconv"
)

func main() {
	n := strconv.Atoi("42")
	fmt.Println(n)
}`,
                kind: 'compile',
                error: `assignment mismatch: 1 variable but strconv.Atoi returns 2 values`,
                meaning: 'Every result must be received. Go won’t let you silently drop the error.',
                fixes: [
                    {
                        title: 'Receive both and check the error',
                        code: `n, err := strconv.Atoi("42")
if err != nil {
	return err
}`,
                        when: 'Almost always.',
                    },
                    {
                        title: 'Discard it on purpose',
                        code: `n, _ := strconv.Atoi("42")`,
                        when: 'Rarely, and only when the input is a constant you control.',
                    },
                ],
            },
            recall: [
                {
                    question: 'How does a Go function report failure?',
                    answer: 'It returns an `error` as its last result. `nil` means success.',
                },
                {
                    question: 'Are arguments passed by value or by reference?',
                    answer: 'Always by value: the function gets a copy. Passing a pointer copies the address, so the function can change what it points to.',
                },
                {
                    question: 'What does `f(items...)` mean?',
                    answer: 'Pass the elements of the slice `items` as the arguments of a variadic function.',
                },
            ],
            hub: ['projects.policy'],
            reader: true,
            teach: 'Explain when you would return `(T, bool)` and when `(T, error)`.',
        },
        {
            id: 'control',
            title: 'If, for and switch',
            question: 'Which path does this code take, and where does it return early?',
            idea: 'One loop keyword, a switch that doesn’t fall through, and early returns that keep code flat.',
            why: 'Go keeps few ways to branch so that everyone’s code looks alike and reads top to bottom.',
            model: [
                '`for` is every loop: `for range 3`, `for i, v := range items`, `for condition`, and `for` alone forever.',
                '`switch` runs the first matching case and stops. Without a value it works like an if/else chain.',
                'Handle the bad case and return. The main path stays at the left edge.',
            ],
            php: 'No `while`, `foreach` or ternary. No `break` at the end of each case.',
            node: '`range` is like `for...of` with the index included. Conditions must be real booleans: no truthy values.',
            failure: 'A case in the wrong order catches values meant for a later one, and the later case never runs.',
            example: `if err := auth.Authorize(r, models.UpdateProject(r, &project)); err != nil {
    return web.Fail(err) // err only exists inside this if
}

switch r {
case RoleOwner:
    return "an owner"
case RoleEditor:
    return "an editor"
default:
    return string(r) // no fall through, no break needed
}`,
            predictWhy: 'For `2`, the case `i >= 0` already matches, so `i == 2` is never reached.',
            ref: {
                path: 'models/project.go',
                anchor: 'func (r MemberRole) Label() string {',
                note: 'A switch on a value, with a default.',
            },
            check: [
                'Does each switch on a status have a sensible `default`?',
                'Could nested ifs become early returns?',
            ],
            task: 'Use a switch to move a task to its next status, and range to count the open ones.',
            hints: ['Return `"", false` from `default`.', '`for _, status := range statuses`'],
            quiz: [
                {
                    question: 'The loop multiplies each estimate. What does this print?',
                    example: 'Example_rangeCopies',
                    options: ['[10 20 30]', '[1 2 3]', '[1 2 30]'],
                    answer: 1,
                    why: '`e` is a copy of each element. Write through the index to change the slice: `for i := range estimates { estimates[i] *= 10 }`.',
                },
                {
                    question: 'A `switch` with no value checks each case from the top. What does this print?',
                    example: 'Example_switchTrue',
                    options: ['busy', 'busy\nfine', 'overloaded', 'fine'],
                    answer: 0,
                    why: 'The first true case runs and the switch ends. There is no fall-through, so `fine` is not printed even though `open > 0` is also true.',
                },
            ],
            broken: {
                code: `package main

func label(done bool) string {
	if done {
		return "done"
	} else if !done {
		return "open"
	}
}

func main() { println(label(true)) }`,
                kind: 'compile',
                error: `missing return`,
                meaning:
                    'The compiler doesn’t work out that `done` or `!done` covers every case. A function with results must end in a `return` (or a panic) on every path.',
                fixes: [
                    {
                        title: 'Return early, then return at the end',
                        code: `if done {
	return "done"
}
return "open"`,
                        when: 'Always: early returns keep the code flat.',
                    },
                ],
            },
            recall: [
                {
                    question: 'How many loop keywords does Go have?',
                    answer: 'One, `for`. It covers `while` (`for cond {}`), infinite loops (`for {}`), counting (`for i := range 10`) and `range` over collections.',
                },
                {
                    question: 'Does `switch` fall through to the next case?',
                    answer: 'No. Each case ends on its own. `fallthrough` exists but is rare.',
                },
                {
                    question: 'In `if err := save(); err != nil {`, where does `err` exist?',
                    answer: 'Only inside the `if` and its `else` branches.',
                },
            ],
            hub: ['projects.policy', 'projects.members'],
            reader: true,
            teach: 'Explain why Go code puts the error case first.',
        },
    ],
};
