import type { Part } from './types';

export const tools: Part = {
    id: 'tools',
    title: 'Bigger tools',
    summary: 'Generics, closures, context and testing: the parts the framework builds on.',
    lessons: [
        {
            id: 'generics',
            title: 'Generics',
            question: 'What types can T be, and what may the code do with them?',
            idea: 'A type parameter lets one function work with many types and keep them exact.',
            why: 'Without generics you either repeat code or use `any` and lose the checks.',
            model: [
                'Read `[T any]` as “for some type T, chosen by the caller”. The constraint says what T must support.',
                'Go often works T out from the arguments. When it appears only in the result, you must write it.',
                'Since Go 1.27 methods can have their own type parameters, as in `r.Validate[Form]()`.',
            ],
            php: 'Like `@template T`, but the compiler checks it.',
            node: 'Like TypeScript generics, but types still exist when the program runs.',
            failure:
                'A PATCH form uses plain `string`. A missing field and an empty one look the same, so descriptions get erased.',
            example: `form, err := r.Validate[UpdateTaskForm]()

if form.Title.Present {                // Sometimes[string]
    values["title"] = form.Title.Value // a string, no cast
}`,
            predictWhy: 'For the empty slice, T is int, so its zero value is 0 and `ok` is false.',
            ref: {
                path: 'handlers/tasks/tasks.go',
                anchor: 'type UpdateTaskForm struct {',
                note: 'Sometimes[T] remembers whether each field was sent.',
            },
            check: [
                'Does it work for at least two real types, or is it speculative?',
                'Would a small interface be simpler?',
            ],
            task: 'Write Map, and an Optional that tells “missing” from “empty”.',
            hints: ['Make the result slice with type `[]R`.', 'Check `Present`, not whether the value is zero.'],
            quiz: [
                {
                    question: 'No type arguments are written. What does this print?',
                    example: 'Example_mapInferred',
                    options: ['["1" "2" "3"]', '[1 2 3]', 'compile error: cannot infer R'],
                    answer: 0,
                    why: 'Go infers `T = int` from the slice and `R = string` from the result of `strconv.Itoa`. `%q` quotes each string.',
                },
                {
                    question: '`~int` in a constraint. What does this print?',
                    example: 'Example_constraint',
                    options: [
                        '30 generics_test.Minutes 3.5',
                        '30 int 3.5',
                        '30 generics_test.Minutes 3',
                        'compile error: 20 is not Minutes',
                    ],
                    answer: 0,
                    why: '`T` is inferred as `Minutes`, and the untyped constant 20 becomes a `Minutes`. `~int` allows any type whose underlying type is int. With 1.5 and 2, `T` is `float64`.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func Sum[T ~int | ~float64](values ...T) T {
	var total T
	for _, v := range values {
		total += v
	}
	return total
}

func main() {
	fmt.Println(Sum("a", "b"))
}`,
                kind: 'compile',
                error: `string does not satisfy ~int | ~float64 (string missing in ~int | ~float64)`,
                meaning:
                    'The constraint lists the types `T` may be. It is checked at the call, at compile time, so no wrong type reaches the function.',
                fixes: [
                    {
                        title: 'Pass a type the constraint allows',
                        code: `Sum(1, 2)`,
                        when: 'When the call is the mistake.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What does `[T any]` mean?',
                    answer: 'The function has a type parameter `T` that can be any type. Callers usually don’t write it; Go infers it.',
                },
                {
                    question: 'What does `~int` mean in a constraint?',
                    answer: 'Any type whose underlying type is `int`, including named types such as `type Minutes int`.',
                },
                {
                    question: 'Where does this app use generics most?',
                    answer: 'In framework calls such as `model.Query[models.Task]()` and `r.Validate[UpdateTaskForm]()`, where the type argument says what to load or decode.',
                },
            ],
            hub: ['tasks.edit'],
            reader: true,
            teach: 'Explain when to use generics and when to use an interface.',
        },
        {
            id: 'iterators',
            title: 'Iterators: range over functions',
            question: 'What does this loop really call, and when does the work happen?',
            idea: 'Since Go 1.23, `for x := range f` works when `f` is a function that calls `yield` for each value. The loop body is that `yield`.',
            why: 'An iterator lets a library hand you items one at a time, such as rows from a big table, without loading them all or exposing how it fetches them.',
            model: [
                '`iter.Seq[V]` is `func(yield func(V) bool)`. `iter.Seq2[K, V]` yields two values, often a value and an `error`.',
                'Each time the iterator calls `yield(v)`, your loop body runs once with `v`. When the body finishes, `yield` returns `true` and the iterator continues.',
                'When the body hits `break` or `return`, `yield` returns `false`, and the iterator must stop. Its deferred calls then run, which is how a database cursor gets closed.',
                'Nothing runs until something ranges over the iterator. Creating it is free.',
                'The standard library speaks iterators: `slices.All`, `slices.Values`, `maps.Keys`, `slices.Collect`, `slices.Sorted`.',
                'With `iter.Seq2[T, error]`, check `err` inside the loop body on every step, as the export job does.',
            ],
            php: 'Like a PHP generator (`yield`) or `LazyCollection`: values are produced on demand. The difference is direction: Go’s iterator calls your loop body, rather than your loop pulling from the generator.',
            node: 'Like a JavaScript generator used with `for…of`, but there is no generator object and no `next()`. The iterator is an ordinary function, and the loop body is passed to it.',
            compare: [
                {
                    topic: 'Produce on demand',
                    php: '`yield` in a generator',
                    js: '`function*` with `yield`',
                    go: 'a function that calls `yield(v)`',
                },
                {
                    topic: 'Consume',
                    php: '`foreach ($gen as $v)`',
                    js: '`for (const v of gen)`',
                    go: '`for v := range seq`',
                },
                {
                    topic: 'Stop early',
                    php: '`break`',
                    js: '`break` (calls `return()`)',
                    go: '`break` makes `yield` return `false`',
                },
                {
                    topic: 'Big query',
                    php: '`Task::lazyById(500)`',
                    js: 'a streaming cursor',
                    go: '`model.Query[models.Task]().LazyByID(ctx, 500)`',
                },
                {
                    topic: 'Sorted keys',
                    php: '`ksort($m); array_keys($m)`',
                    js: '`Object.keys(m).sort()`',
                    go: '`slices.Sorted(maps.Keys(m))`',
                },
            ],
            failure:
                'An AI writes an iterator that ignores what `yield` returns. It works in every test that reads to the end. The first caller that uses `break` crashes the process with a runtime panic.',
            example: `for task, err := range model.Query[models.Task]().
        WhereEq("project_id", j.ProjectID).
        OrderBy("id").
        LazyByID(ctx, 500) {          // iter.Seq2[models.Task, error]: 500 rows per query
        if err != nil {
            return err                // stops the iterator too
        }
        w.Write(row(task))            // one task at a time, never all in memory
    }`,
            predictWhy:
                'The loop and the iterator take turns. `countdown` prints “yield 3” and calls `yield`, which runs the loop body (“got 3”). On 2 the body breaks, so `yield` returns `false` and the iterator prints “stopped” and returns. It never produces 1.',
            quiz: [
                {
                    question: 'An iterator is created, then collected. What does this print?',
                    example: 'Example_lazy',
                    options: [
                        'making 1\nmaking 2\ncreated\n[1 2]',
                        'created\nmaking 1\nmaking 2\n[1 2]',
                        'created\n[1 2]',
                    ],
                    answer: 1,
                    why: '`upTo(2)` only returns a function. Nothing runs until `slices.Collect` ranges over it, so “created” comes first.',
                },
                {
                    question: 'Map keys through two iterator helpers. What does this print?',
                    example: 'Example_sortedKeys',
                    options: ['[review todo doing]', '[doing review todo]', 'It changes from run to run'],
                    answer: 1,
                    why: '`maps.Keys` yields the keys in random order, and `slices.Sorted` collects them into a slice and sorts it. This is the idiomatic way to range over a map in a stable order.',
                },
            ],
            broken: {
                code: `package main

    import "fmt"

    func numbers(yield func(int) bool) {
    	for i := range 3 {
    		yield(i)
    	}
    }

    func main() {
    	for n := range numbers {
    		fmt.Println(n)
    		break
    	}
    }`,
                kind: 'runtime',
                error: `panic: runtime error: range function continued iteration after function for loop body returned false`,
                meaning:
                    'After `break`, `yield` returned `false`, but `numbers` called it again. The runtime checks this and panics, because the loop has already finished.',
                fixes: [
                    {
                        title: 'Stop when yield says so',
                        code: 'for i := range 3 {\n\tif !yield(i) {\n\t\treturn\n\t}\n}',
                        when: 'In every iterator you write.',
                    },
                ],
            },
            ref: {
                path: 'jobs/exports.go',
                anchor: 'for task, err := range model.Query[models.Task]().',
                lines: 8,
                note: 'The CSV export reads a project’s tasks 500 rows at a time with LazyByID, an iter.Seq2[Task, error], and checks err on every step.',
            },
            hub: ['projects.export'],
            check: [
                'Does every custom iterator return when `yield` returns `false`?',
                'Is `err` checked inside the loop for an `iter.Seq2[T, error]`?',
                'Would a plain slice be simpler here?',
            ],
            recall: [
                {
                    question: 'What is `iter.Seq[int]`?',
                    answer: 'A function type, `func(yield func(int) bool)`. Ranging over it runs the loop body each time it calls `yield`.',
                },
                {
                    question: 'What does `yield` returning `false` mean?',
                    answer: 'The loop body broke or returned. The iterator must stop and return.',
                },
                {
                    question: 'When does an iterator’s code run?',
                    answer: 'Only while something ranges over it. Creating it does nothing.',
                },
            ],
            teach: 'Explain who calls whom when `for x := range seq` runs, and what happens on `break`.',
        },
        {
            id: 'closures',
            title: 'Closures and middleware',
            question: 'Which variables does this function value remember, and when does it run?',
            idea: 'A function value can remember variables from where it was created.',
            why: 'You can pass behavior and its data together, without creating a type for every small case.',
            model: [
                'A closure captures the variable itself, not a snapshot. If the variable changes, the closure sees it.',
                'Since Go 1.22, each turn of a `for` loop has its own variable. Variables outside the loop are still shared.',
                'Middleware is a function that takes the next handler and returns a new one.',
            ],
            php: 'Like a closure with `use (&$x)`: captured by reference by default.',
            node: 'The same as JavaScript closures. Loop variables behave like `let`.',
            failure:
                'A deferred prop captures the outer request and is run later, instead of using the `ctx` it was given.',
            example: `func ViewProject(ctx context.Context, project *Project) auth.Ability[User] {
    return func(user *User) error {
        // remembers ctx and project
    }
}`,
            predictWhy: 'Each closure has its own `i`, but they all share `total`.',
            ref: {
                path: 'models/project.go',
                anchor: 'func ManageProject(',
                note: 'Returns a function that remembers which project to check.',
            },
            check: [
                'Which captured variables can change before the closure runs?',
                'Does it use the context it was given?',
            ],
            task: 'Write independent counters, then chain middleware in the right order.',
            hints: ['Declare `count` outside the returned function.', 'Wrap from the last middleware to the first.'],
            quiz: [
                {
                    question: 'Two counters from the same function. What does this print?',
                    example: 'Example_counters',
                    options: ['3 3', '3 1', '1 1', '4 1'],
                    answer: 1,
                    why: 'Each call to `counter` creates a new `n`, and the returned function keeps it alive. `a` and `b` each have their own.',
                },
                {
                    question: 'Two wrappers around a handler. What does this print?',
                    example: 'Example_middlewareOrder',
                    options: [
                        'auth before\nlog before\nhandler\nlog after\nauth after',
                        'auth before\nlog before\nhandler\nauth after\nlog after',
                        'log before\nauth before\nhandler\nauth after\nlog after',
                    ],
                    answer: 0,
                    why: 'Each wrapper runs its “before”, calls `next`, then its “after”. The outermost wrapper starts first and finishes last, like nested Laravel middleware.',
                },
            ],
            recall: [
                {
                    question: 'What is a closure?',
                    answer: 'A function value that uses variables from the scope where it was created. It keeps them alive as long as it exists.',
                },
                {
                    question: 'Does a closure copy the variables it uses?',
                    answer: 'No, it shares them. If the variable changes later, the closure sees the new value.',
                },
                {
                    question: 'How is middleware built from closures?',
                    answer: 'A function takes the next handler and returns a new handler that does work before and after calling it.',
                },
            ],
            hub: ['projects.policy', 'events.actor'],
            reader: true,
            teach: 'Explain how a policy function keeps access to its project.',
        },
        {
            id: 'contexts',
            title: 'Context',
            question: 'Where does this context come from, and what stops the work when it ends?',
            idea: 'A context carries a cancellation signal, a deadline and request-scoped values.',
            why: 'When a user leaves or a deadline passes, all the work for that request should be able to stop.',
            model: [
                'Contexts form a tree. Canceling a parent cancels its children, never the other way.',
                'Cancellation is a signal, not a kill switch. Code must check `ctx.Done()` or call something that does.',
                'It is the first parameter. Call every cancel function, usually with defer, or resources can leak.',
            ],
            php: 'Replaces global request helpers. PHP-FPM ends the process for you, but Go does not end your goroutines.',
            node: 'Like `AbortSignal`, plus request values.',
            failure:
                'Inside a transaction, a query uses the outer `r`. It runs outside the transaction and doesn’t roll back.',
            example: `err := db.Transaction(r, func(ctx context.Context) error {
    return model.Create(ctx, project) // ctx, not r
})

ctx, cancel := context.WithTimeout(ctx, 5*time.Second)
defer cancel()`,
            predictWhy: 'Canceling the child leaves the parent alone. Canceling the parent reaches the sibling.',
            ref: {
                path: 'actions/projects.go',
                anchor: 'func CreateProject(',
                note: 'All three writes use the transaction’s ctx.',
            },
            check: [
                'Is the inner context used inside each closure?',
                'Is a context stored in a struct or dropped for `Background()`?',
                'Are values only for request data, not optional arguments?',
            ],
            task: 'Carry an actor, and stop a loop when the context ends.',
            hints: ['Use the private key type with `context.WithValue`.', 'Check `ctx.Err()` before each call.'],
            quiz: [
                {
                    question: 'Cancel the parent of a context with a one-hour timeout. What does this print?',
                    example: 'Example_cancelPropagates',
                    options: [
                        '<nil>\ncontext canceled true',
                        '<nil>\n<nil> false',
                        '<nil>\ncontext deadline exceeded false',
                    ],
                    answer: 0,
                    why: 'Cancelling a parent cancels every context derived from it, even one with its own timeout. `Err()` is then `context.Canceled`; it would be `context.DeadlineExceeded` if the timeout had fired.',
                },
                {
                    question: 'A value stored in a parent context. What does this print?',
                    example: 'Example_values',
                    options: ['ada true <nil>', 'ada true user', '<nil> false <nil>'],
                    answer: 0,
                    why: 'A child context sees its parent’s values. Keys are compared by type and value, so the string `"user"` is not `userKey{}`. Unexported key types stop other packages colliding with yours.',
                },
            ],
            broken: {
                code: `package main

import (
	"context"
	"fmt"
	"time"
)

func main() {
	ctx, _ := context.WithTimeout(context.Background(), time.Second)
	fmt.Println(ctx.Err())
}`,
                kind: 'vet',
                error: `the cancel function returned by context.WithTimeout should be called, not discarded, to avoid a context leak`,
                meaning:
                    '`WithTimeout`, `WithDeadline` and `WithCancel` return a `cancel` function that releases the context’s timer. Dropping it keeps them alive until the deadline.',
                fixes: [
                    {
                        title: 'Defer cancel',
                        code: `ctx, cancel := context.WithTimeout(ctx, time.Second)
defer cancel()`,
                        when: 'Always, right after creating it.',
                    },
                ],
            },
            recall: [
                {
                    question: 'Why is `ctx` the first parameter of so many functions?',
                    answer: 'So cancellation, deadlines and request values flow down every call. When the request ends, everything below can stop.',
                },
                {
                    question: 'What happens to child contexts when the parent is cancelled?',
                    answer: 'They are all cancelled too.',
                },
                {
                    question: 'In a handler, where does the context come from?',
                    answer: 'From the request: `*web.Request` is itself a `context.Context`, so handlers pass `r` where a context is needed.',
                },
            ],
            hub: ['projects.create', 'events.actor'],
            reader: true,
            teach: 'Explain what cancellation does, and what it can’t do.',
        },
        {
            id: 'tabletests',
            title: 'Testing with tables',
            question: 'What cases does the table cover, and which one is missing?',
            idea: 'A test is a Go function. A table lists cases, and one loop runs them.',
            why: 'When adding a case costs one line, you test the edges and not just the happy path.',
            model: [
                '`_test.go` files stay out of the build. `t.Errorf` continues and `t.Fatalf` stops this test.',
                '`t.Run` gives each case a name you can run alone.',
                'A test is worth having only if a broken implementation would fail it.',
            ],
            php: 'Like a Pest dataset, with no assertion library needed.',
            node: 'Like `test.each`, with the runner built into the language tools.',
            failure: 'A suite has 100% coverage but compares only one easy input. The bug ships anyway.',
            example: `for _, tc := range []struct {
    name, input, want string
}{
    {"trims", " Launch ", "launch"},
    {"joins", "big launch", "big-launch"},
} {
    t.Run(tc.name, func(t *testing.T) {
        if got := Slug(tc.input); got != tc.want {
            t.Errorf("Slug(%q) = %q, want %q", tc.input, got, tc.want)
        }
    })
}`,
            predictWhy: 'The broken function squares instead of doubling. Inputs 0 and 2 can’t see that, and 3 can.',
            ref: {
                path: 'tests/feature/projects_and_tasks_test.go',
                anchor: 'func TestProjectsCRUDArchiveAndAuthorization',
                lines: 34,
                note: 'Feature tests here use one client to drive real requests.',
            },
            check: [
                'Which bug would make this test fail?',
                'Are empty, boundary and error cases covered?',
                'Does it test behavior and not internals?',
            ],
            task: 'Write the table. Your cases must catch four broken functions.',
            hints: [
                'Each broken function’s name tells you the input to try.',
                'You need several spaces in one case, and several words in another.',
            ],
            quiz: [
                {
                    question: 'Every table test is this loop. What does it print?',
                    example: 'Example_table',
                    options: [
                        'zero true\none true\nmany true',
                        'zero true\none true\nmany false',
                        'zero false\none true\nmany true',
                    ],
                    answer: 1,
                    why: 'The `many` row expects 11, but 5×2 is 10, so that row fails. In a real test, `t.Run(tc.name, ...)` reports the failing row by name, and the other rows still run.',
                },
            ],
            recall: [
                {
                    question: 'What makes a function a test?',
                    answer: 'It lives in a `_test.go` file, is named `TestXxx`, and takes `t *testing.T`.',
                },
                {
                    question: 'What does `t.Run` add to a table test?',
                    answer: 'A named subtest per row, so failures name the case and `go test -run TestX/name` runs just one.',
                },
                {
                    question: 'What is the difference between `t.Error` and `t.Fatal`?',
                    answer: '`t.Error` records a failure and continues. `t.Fatal` records it and stops this test.',
                },
            ],
            hub: ['data.tests'],
            teach: 'Explain how you know a test is good.',
        },
    ],
};
