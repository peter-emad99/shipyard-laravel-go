import type { Part } from './types';

export const failure: Part = {
    id: 'failure',
    title: 'Failure',
    summary: 'Errors as values, error chains, guaranteed cleanup, and what panics are for.',
    lessons: [
        {
            id: 'errs',
            title: 'Errors are values',
            question: 'What happens on the error path, and is the error checked before the value is used?',
            idea: 'A function that can fail returns an error, and the caller decides what to do next.',
            why: 'Exceptions can leave from any line. Go makes each failure path visible exactly where it can happen.',
            model: [
                '`error` is an interface with one method, `Error() string`.',
                'Handle, return or deliberately ignore each error. Do it once: logging and returning reports it twice.',
                'When err isn’t nil, don’t use the other results unless the docs say you can.',
            ],
            php: 'Instead of try/catch around a block, each call is checked on the next line.',
            node: 'Like awaiting a result object with an error field, but the language convention is universal.',
            failure: '`hours, _ := strconv.Atoi(input)` turns a typing mistake into zero, and the invoice is wrong.',
            example: `project, err := model.FromRoute[models.Project](r, "project")
if err != nil {
    return web.Fail(err)
}
// from here project is valid`,
            predictWhy: 'Atoi failed, but its error was dropped. The zero value continued as if it were real.',
            ref: {
                path: 'handlers/projects/projects.go',
                anchor: 'func Edit(r *web.Request) *web.Response {',
                note: 'Every step is checked and the main path stays flat.',
            },
            check: ['Is there a `_` where an error should be?', 'Is an error both logged and returned?'],
            task: 'Stop an estimate parser from hiding bad input.',
            hints: ['Return 0 and the error from Atoi.', 'Check the range after parsing.'],
            quiz: [
                {
                    question: 'Two errors with the same text. What does this print?',
                    example: 'Example_sentinels',
                    options: ['true true', 'false true', 'false false'],
                    answer: 1,
                    why: 'Each `errors.New` call makes a new, distinct error, even with the same text. Compare against a shared variable such as `ErrArchived`, or use `errors.Is`.',
                },
                {
                    question: 'Parsing bad input. What does this print?',
                    example: 'Example_valueAndError',
                    options: [
                        '0\nstrconv.Atoi: parsing "12a": invalid syntax',
                        '12\nstrconv.Atoi: parsing "12a": invalid syntax',
                        '<nil>\ninvalid syntax',
                    ],
                    answer: 0,
                    why: 'On failure a function returns the zero value and an error. Here 0 looks like a real number, which is why you check `err` before using `n`. The message names the function and the input.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"strconv"
)

func main() {
	n, err := strconv.Atoi("12a")
	fmt.Println(n)
}`,
                kind: 'compile',
                error: `declared and not used: err`,
                meaning:
                    'The error was received and then ignored. Go rejects unused variables, which catches many unchecked errors. Writing `n, _ :=` would compile and hide the failure.',
                fixes: [
                    {
                        title: 'Check it',
                        code: `n, err := strconv.Atoi("12a")
if err != nil {
	return fmt.Errorf("parsing estimate: %w", err)
}`,
                        when: 'Always.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What is an `error`?',
                    answer: 'An interface with one method, `Error() string`. Any type with that method is an error.',
                },
                {
                    question: 'What should you assume about the other results when `err != nil`?',
                    answer: 'Nothing useful: usually zero values. Don’t use them.',
                },
                {
                    question: 'What is a sentinel error?',
                    answer: 'A package-level error variable such as `sql.ErrNoRows`, which callers compare against with `errors.Is`.',
                },
            ],
            hub: ['errors.archived', 'projects.edit'],
            reader: true,
            teach: 'Defend `if err != nil` to someone who prefers exceptions, including its cost.',
        },
        {
            id: 'wrapping',
            title: 'Wrapping and inspecting errors',
            question: 'What context does this error add, and can the caller still find the cause?',
            idea: '`%w` adds context and keeps the original error findable.',
            why: 'A person reading logs needs the story. Code needs to recognize the cause. Wrapping serves both.',
            model: [
                'Think of a chain: “delivering webhook: posting: timeout”. Each layer adds what it was doing.',
                '`errors.Is` looks for a specific error in the chain. `errors.AsType[T]` finds one of a type and returns it. Older code uses `errors.As`.',
                'Wrapping makes the cause part of your API. Use `%v` when you want to hide it.',
            ],
            php: 'Like passing `$previous` to an exception, then checking it with `instanceof`.',
            node: 'Like `new Error(msg, { cause })`, with standard helpers to search the causes.',
            failure:
                'Code compares `err == ErrNotFound`. Someone adds wrapping, the comparison stops matching, and 404s become 500s.',
            example: `return fmt.Errorf("delivering %s webhook for project %d: %w", j.Event, project.ID, err)

if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
    retry(tooMany.RetryAfter)
}`,
            predictWhy: 'The text is identical. Only `%w` keeps a link to the original for `errors.Is`.',
            ref: {
                path: 'handlers/sessions/sessions.go',
                anchor: 'if tooMany, ok := errors.AsType',
                lines: 5,
                note: 'Finds one error type and uses the data inside it.',
            },
            check: ['Does the message say what was being done?', 'Is an error compared with `==` or by its text?'],
            task: 'Wrap a sentinel error, and pull a typed error out of a chain.',
            hints: ['`fmt.Errorf("loading task %d: %w", id, ErrNotFound)`', '`errors.AsType[*FieldError](err)`'],
            quiz: [
                {
                    question: 'Wrapped with `%w`. What does this print?',
                    example: 'Example_wrapW',
                    options: [
                        'loading project 7: not found\ntrue',
                        'loading project 7: not found\nfalse',
                        'not found\ntrue',
                    ],
                    answer: 0,
                    why: '`%w` puts the cause’s text in the message and keeps the error itself inside, so `errors.Is` still finds `ErrNotFound`.',
                },
                {
                    question: 'The same error, formatted with `%v`. What does this print?',
                    example: 'Example_wrapV',
                    options: ['true', 'false'],
                    answer: 1,
                    why: '`%v` copies only the text. The original error is gone, so `errors.Is` can’t find it.',
                },
                {
                    question: 'A typed error inside a wrapped one. What does this print?',
                    example: 'Example_asType',
                    options: [
                        '10 uploading: over the limit of 10',
                        '0 uploading: over the limit of 10',
                        'Nothing is printed',
                    ],
                    answer: 0,
                    why: '`errors.AsType[*LimitError]` walks the chain, finds the `*LimitError` and returns it typed, so you can read `Limit`. It is new in Go 1.26; older code uses `errors.As(err, &target)`.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	err := fmt.Errorf("loading project %d: %w", 7, "not found")
	fmt.Println(err)
}`,
                kind: 'vet',
                error: `fmt.Errorf format %w has arg "not found" of wrong type string`,
                meaning:
                    '`%w` needs an error to wrap. A string compiles, but `go vet` catches it. At run time the message would read `loading project 7: %!w(string=not found)`.',
                fixes: [
                    {
                        title: 'Wrap an error value',
                        code: `var ErrNotFound = errors.New("not found")

err := fmt.Errorf("loading project %d: %w", 7, ErrNotFound)`,
                        when: 'When callers may check for the cause.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What is the difference between `%w` and `%v` in `fmt.Errorf`?',
                    answer: '`%w` keeps the original error so `errors.Is` and `errors.AsType` can find it. `%v` keeps only its text.',
                },
                {
                    question: 'What does `errors.Is(err, target)` do?',
                    answer: 'Walks the wrapped chain and reports whether any error in it equals `target`.',
                },
                {
                    question: 'What should the added context say?',
                    answer: 'What this function was doing, with the IDs involved, such as `loading project 7`. Not “error” or “failed”.',
                },
            ],
            hub: ['auth.login', 'tasks.complete'],
            reader: true,
            teach: 'Explain when `%v` is the better choice.',
        },
        {
            id: 'cleanup',
            title: 'Cleanup with defer',
            question: 'What runs when this function returns, and in what order?',
            idea: '`defer` runs a call when the function ends, however it ends.',
            why: 'Opening and closing should sit next to each other, so a new early return can’t forget the cleanup.',
            model: [
                'Deferred calls run last in, first out.',
                'The arguments are evaluated now. A closure body is evaluated later.',
                'Defer waits for the function, not the loop or block. In a loop, move the body into its own function.',
            ],
            php: 'Like `finally`, without the extra indentation.',
            node: 'Like `finally`, or the newer `using` declarations, but tied to the function.',
            failure:
                'A loop opens 10,000 files and defers each Close. None closes until the end, and the process runs out of files.',
            example: `file, err := upload.Open()
if err != nil {
    return err
}
defer file.Close() // after the error check`,
            predictWhy:
                'The last defer runs first and its closure sees `n = 2`. The first defer saved `n = 1` as its argument.',
            ref: {
                path: 'jobs/middleware.go',
                anchor: 'func withoutOverlapping(',
                note: 'The lock is released even if the job returns early.',
            },
            check: [
                'Is `defer` after the error check?',
                'Is it inside a loop?',
                'Does a failed Close matter, as it does after writing?',
            ],
            task: 'Close a file exactly once and report the right error.',
            hints: ['Use the named result `err`.', 'In a deferred closure, keep the write error if there is one.'],
            quiz: [
                {
                    question: 'Three deferred calls in a loop. What does this print?',
                    example: 'Example_deferOrder',
                    options: [
                        'working\nclosing 0\nclosing 1\nclosing 2',
                        'working\nclosing 2\nclosing 1\nclosing 0',
                        'closing 0\nclosing 1\nclosing 2\nworking',
                    ],
                    answer: 1,
                    why: 'Deferred calls run when the function returns, last in, first out, like closing nested resources in the reverse order you opened them.',
                },
                {
                    question: 'The variable changes after `defer`. What does this print?',
                    example: 'Example_argumentsNow',
                    options: [
                        'now done\ndeferred sees done',
                        'now done\ndeferred sees open',
                        'deferred sees open\nnow done',
                    ],
                    answer: 1,
                    why: 'A deferred call’s arguments are evaluated when the `defer` line runs. To see the final value, defer a closure: `defer func() { fmt.Println(status) }()`.',
                },
                {
                    question: 'A deferred function changes the named result. What does this print?',
                    example: 'Example_namedResult',
                    options: ['3', '6', '0'],
                    answer: 1,
                    why: '`return 3` sets the named result `n`, then deferred functions run and can still change it. This is how a deferred function turns a panic or a close error into the returned error.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"net/http"
)

func main() {
	resp, err := http.Get("https://example.com")
	defer resp.Body.Close()
	if err != nil {
		fmt.Println(err)
		return
	}
	fmt.Println(resp.Status)
}`,
                kind: 'vet',
                error: `using resp before checking for errors`,
                meaning:
                    'When `http.Get` fails, `resp` is nil. `resp.Body` is evaluated as soon as the `defer` line runs, so the program panics right there, before it can print the error.',
                fixes: [
                    {
                        title: 'Check, then defer',
                        code: `resp, err := http.Get(url)
if err != nil {
	return err
}
defer resp.Body.Close()`,
                        when: 'Always: open, check the error, then defer the cleanup.',
                    },
                ],
            },
            recall: [
                {
                    question: 'When does a deferred call run?',
                    answer: 'When the surrounding function returns, whether normally, early, or by panicking.',
                },
                {
                    question: 'In what order do several deferred calls run?',
                    answer: 'Last in, first out.',
                },
                {
                    question: 'When are a deferred call’s arguments evaluated?',
                    answer: 'Immediately, at the `defer` line. Only the call itself waits.',
                },
            ],
            hub: ['bg.batch', 'bg.tracing'],
            reader: true,
            teach: 'Explain when deferred arguments and deferred closures see different values.',
        },
        {
            id: 'panics',
            title: 'Panic and recover',
            question: 'Is this a bug that should crash, or a failure that should be an error?',
            idea: 'A panic means a bug or an impossible state. Errors are for things that can happen.',
            why: 'Some mistakes make it unsafe to continue, such as an out-of-range index. Panicking stops that goroutine from using bad state.',
            model: [
                'A panic runs the deferred calls on its way up. If nobody recovers, the whole program exits.',
                '`recover` works only when called directly by a deferred function, and only in the same goroutine.',
                'Recover at a boundary, such as a server or worker. Don’t use it for normal control flow.',
            ],
            php: 'An uncaught PHP error ends one request. An unrecovered Go panic in a goroutine ends every request.',
            node: 'Similar to an uncaught exception ending the Node process.',
            failure:
                'A handler starts a goroutine that panics. The server’s own recover can’t reach it, and the process exits.',
            example: `defer func() {
    if value := recover(); value != nil {
        err = fmt.Errorf("recovered: %v", value)
    }
}()`,
            predictWhy:
                'Writing to the nil map panics. The cleanup runs, the caller recovers, and neither “after” nor “done” is printed.',
            ref: {
                path: 'models/project.go',
                anchor: 'func (p Project) RoleOf(',
                lines: 4,
                note: 'A nil check prevents a panic. It is better than recovering from one.',
            },
            check: [
                'Could an index, nil pointer, nil map or type assertion panic?',
                'Who recovers in each goroutine you start?',
            ],
            task: 'Turn a panic into an error, and prevent another one.',
            hints: ['Assign to the named result inside the deferred function.', 'Check the length first.'],
            quiz: [
                {
                    question: '`safely` recovers. What does this print?',
                    example: 'Example_recover',
                    options: [
                        '<nil>',
                        'recovered: assignment to entry in nil map',
                        'panic: assignment to entry in nil map',
                    ],
                    answer: 1,
                    why: '`recover` works only inside a deferred function, in the goroutine that panicked. It stops the panic, and the deferred function sets the named result.',
                },
                {
                    question: 'A panic with a deferred call on the way. What does this print?',
                    example: 'Example_deferDuringPanic',
                    options: ['recovered: boom', 'cleanup\nrecovered: boom', 'recovered: boom\ncleanup'],
                    answer: 1,
                    why: 'A panic unwinds the stack and runs every deferred call on the way, innermost first. `cleanup` runs in the inner function, then `safely`’s deferred `recover` stops the panic.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	var value any = "42"
	n := value.(int)
	fmt.Println(n + 1)
}`,
                kind: 'runtime',
                error: `panic: interface conversion: interface {} is string, not int`,
                meaning:
                    'A type assertion with one result panics when the type is wrong. Use the two-result form when the value might be something else.',
                fixes: [
                    {
                        title: 'Ask with comma ok',
                        code: `n, ok := value.(int)
if !ok {
	return fmt.Errorf("want an int, got %T", value)
}`,
                        when: 'Whenever the type isn’t guaranteed.',
                    },
                ],
            },
            recall: [
                {
                    question: 'When should code panic instead of returning an error?',
                    answer: 'For bugs and impossible states, such as a broken invariant at startup. Anything a user or the network can cause is an error.',
                },
                {
                    question: 'Where does `recover` work?',
                    answer: 'Only in a deferred function, and only for a panic in the same goroutine.',
                },
                {
                    question: 'What does the framework do with a panic in a handler?',
                    answer: 'It recovers it and renders an error response. A panic in a goroutine you started yourself crashes the process.',
                },
            ],
            hub: ['projects.policy'],
            teach: 'Explain why recover in a handler can’t protect a goroutine it started.',
        },
    ],
};
