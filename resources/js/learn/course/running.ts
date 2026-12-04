import type { Part } from './types';

export const running: Part = {
    id: 'running',
    title: 'How Go runs',
    summary: 'What happens between `go build` and a response: the binary, goroutines, the scheduler and memory.',
    lessons: [
        {
            id: 'running',
            title: 'From source to a running server',
            question: 'Does this value live for one call, one request, or the whole process?',
            idea: 'A Go app is one compiled program that starts once and keeps running. Every request is handled inside that one process, at the same time as the others.',
            why: 'PHP-FPM rebuilds the whole app for every request and throws it away after. Go builds it once at startup. That is why Go is fast, and why anything stored at package level is shared by every request.',
            model: [
                '`go build` compiles your code, the framework and the Go runtime into one native binary. There is no interpreter and no virtual machine. Deploying means copying that file.',
                'At startup, Go initializes packages, dependencies first. Inside a package, package-level variables are set in the order they depend on each other, then every `init()` function runs. Then `main()` starts.',
                'Shipyard’s `main` is one line: `laravel.Run(bootstrap.Options())`. It reads the command, such as `serve` or `queue:work`, and runs it until it ends.',
                'The HTTP server runs each handler in a goroutine, so many requests are handled at the same time, on all CPU cores.',
                'Local variables belong to one call. Package-level variables belong to the process: every request sees the same one. Writing to them from handlers needs a mutex, or better, the database or cache.',
                'When `main` returns, the process exits at once. Other goroutines are stopped without running their deferred functions.',
                'A panic inside a handler is recovered by the framework and becomes an error response. A panic in a goroutine you start yourself with `go` is recovered by nobody and crashes the whole process. Use `task.Run`, `r.Background` or a queued job, which recover for you.',
            ],
            php: 'PHP-FPM keeps a pool of worker processes. Each request boots the framework, runs, and frees everything; nothing leaks into the next request. Go is closer to Laravel Octane: boot once, serve many requests, and be careful with shared state.',
            node: 'Like Node, one process stays up and serves every request, and module-level variables are shared. Unlike Node, Go runs handlers on all cores at once, so two requests can touch the same variable at the same moment. That is a data race, not just a stale value.',
            compare: [
                {
                    topic: 'What runs',
                    php: 'Source, compiled by PHP on each request (OPcache keeps it)',
                    js: 'Source, compiled by V8 at runtime',
                    go: 'A native binary, compiled before it starts',
                },
                { topic: 'Boot', php: 'On every request', js: 'Once', go: 'Once' },
                {
                    topic: 'Per request',
                    php: 'One worker process',
                    js: 'One callback on the single JS thread',
                    go: 'One goroutine, on any core',
                },
                {
                    topic: 'Global state',
                    php: 'Gone after the request',
                    js: 'Shared; one thing runs at a time',
                    go: 'Shared; many things run at the same time',
                },
                {
                    topic: 'Panic in a request',
                    php: 'That request fails',
                    js: 'An uncaught error can crash the process',
                    go: 'The framework recovers it; a stray goroutine’s panic crashes the process',
                },
            ],
            diagram: {
                caption: 'One process, from start to exit',
                steps: [
                    {
                        code: 'go build -o shipyard .',
                        note: 'The compiler turns every package, the framework and the runtime into one file.',
                        columns: [
                            { title: 'Disk', boxes: [{ name: 'shipyard', value: 'native binary', kind: 'value' }] },
                        ],
                    },
                    {
                        code: './shipyard serve',
                        note: 'Package variables are set, `init()` functions run, then `main` calls `laravel.Run`, which boots the app once.',
                        columns: [
                            {
                                title: 'Process',
                                boxes: [
                                    { name: 'package variables', value: 'set once', kind: 'shared' },
                                    { name: 'main', value: 'laravel.Run(...)', kind: 'running' },
                                ],
                            },
                        ],
                    },
                    {
                        code: 'GET /projects   GET /tasks   POST /tasks',
                        note: 'Three requests arrive together. Each gets its own goroutine and its own local variables. All of them see the same package variables.',
                        columns: [
                            {
                                title: 'Goroutines',
                                boxes: [
                                    { name: 'request 1', value: 'own locals', kind: 'running' },
                                    { name: 'request 2', value: 'own locals', kind: 'running' },
                                    { name: 'request 3', value: 'own locals', kind: 'running' },
                                ],
                            },
                            {
                                title: 'Shared',
                                boxes: [{ name: 'package variables', value: 'one copy', kind: 'shared' }],
                            },
                        ],
                    },
                    {
                        code: 'main returns',
                        note: 'The process exits. Goroutines still running are stopped where they are; their deferred functions don’t run.',
                        columns: [
                            {
                                title: 'Process',
                                boxes: [
                                    { name: 'goroutines', value: 'stopped', kind: 'gone' },
                                    { name: 'memory', value: 'returned to the OS', kind: 'gone' },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure:
                'An AI caches the current user in a package-level `var current *models.User` set by middleware. It works on your laptop. In production two requests arrive together and one user sees the other’s data.',
            example: `var hits int                      // package level: one for the whole process

func Show(r *web.Request) *web.Response {
    project := models.Project{}   // local: a new one for every request
    hits++                        // every request writes the same int: a data race
    ...
}`,
            predictWhy:
                '`visits` is declared at package level, so it is created once when the program starts and every call shares it. In a server, every request would share it too, at the same time. `greeting` is a local variable, made fresh on every call. Under PHP-FPM both would start over on each request.',
            quiz: [
                {
                    question: 'In what order does Go initialize this package?',
                    example: 'Example_initOrder',
                    options: [
                        'b = 1 → a = b + 1 → init()',
                        'a = b + 1 → b = 1 → init()',
                        'init() → a = b + 1 → b = 1',
                        'init() → b = 1 → a = b + 1',
                    ],
                    answer: 0,
                    why: 'Package variables are set in dependency order, not file order: `a` needs `b`, so `b` goes first. `init()` runs only after every package variable has its value.',
                },
                {
                    question: 'When does a deferred call run?',
                    example: 'Example_deferOrder',
                    options: [
                        'body\ndeferred: runs when the function returns\nafter the call',
                        'body\nafter the call\ndeferred: runs when the function returns',
                        'deferred: runs when the function returns\nbody\nafter the call',
                    ],
                    answer: 0,
                    why: '`defer` belongs to the function it is written in. It runs when that inner function returns, before the caller continues. It is not “at the end of the program” or “at the end of the request”.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"time"
)

func main() {
	defer func() {
		if r := recover(); r != nil {
			fmt.Println("recovered:", r)
		}
	}()

	go func() {
		var counts map[string]int
		counts["visits"]++
	}()

	time.Sleep(100 * time.Millisecond)
	fmt.Println("still running")
}`,
                kind: 'runtime',
                error: `panic: assignment to entry in nil map`,
                meaning:
                    '`recover` only catches a panic in its own goroutine. The panic happens in the goroutine started with `go`, which has no `recover`, so the whole program crashes and “still running” never prints. In a server, every request in flight dies with it.',
                fixes: [
                    {
                        title: 'Let the framework run it',
                        code: 'err := task.Run(ctx, func(ctx context.Context) error {\n\t// a panic here becomes an error\n\treturn nil\n})',
                        when: 'For parallel work inside a request. `r.Background(...)` is the same idea for work after the response.',
                    },
                    {
                        title: 'Fix the bug',
                        code: 'counts := map[string]int{}\ncounts["visits"]++',
                        when: 'Always. Recovering hides the crash; it doesn’t make the code right.',
                    },
                ],
            },
            ref: {
                path: 'main.go',
                anchor: 'laravel.Run(bootstrap.Options())',
                note: 'The whole program starts here. Everything else is set up in bootstrap.Options and runs until the command ends.',
            },
            hub: ['app.bootstrap', 'events.flow'],
            check: [
                'Is anything written to a package-level variable from a handler, job or listener?',
                'Does every `go func()` have a way to report its error and recover its panic?',
                'Does anything rely on state being reset between requests?',
            ],
            recall: [
                {
                    question: 'What does `go build` produce, and what does the server need to run it?',
                    answer: 'One native binary with the runtime inside. The server needs only that file, plus config and assets; no Go install.',
                },
                {
                    question: 'Why is a package-level variable dangerous in a handler?',
                    answer: 'It is shared by every request, and requests run at the same time, so writes race. In PHP-FPM it would reset each request; in Go it never does.',
                },
                {
                    question: 'What happens to running goroutines when `main` returns?',
                    answer: 'The process exits and they are stopped where they are, without running their deferred functions.',
                },
            ],
            change: {
                title: 'Find the shared state',
                steps: [
                    'Search the app for package-level `var` declarations: `grep -rn "^var " --include=*.go .`',
                    'For each, decide: is it set once at startup, or written while requests run?',
                    'Run `go test -race ./...` to let the race detector check the tests.',
                ],
            },
            teach: 'Explain to a PHP developer why a package-level variable in Go behaves differently from a global in PHP-FPM.',
            reader: true,
        },
        {
            id: 'scheduler',
            title: 'Goroutines and the scheduler',
            question: 'When this line waits, what else keeps running?',
            idea: 'Go runs many goroutines on a few OS threads. When a goroutine waits for the network, a channel or a lock, the runtime parks it and runs another one on that thread.',
            why: 'This is why Go code can look blocking and still handle thousands of connections: you write `rows, err := query(ctx)` and the runtime does the event loop for you.',
            model: [
                'There are three pieces: **G** is a goroutine, **M** is an OS thread, and **P** is a slot that lets a thread run Go code. There are `GOMAXPROCS` Ps, by default one per CPU core.',
                'Since Go 1.25, `GOMAXPROCS` also respects a container’s CPU limit on Linux, so a pod limited to 2 CPUs runs Go code on 2 threads at a time.',
                'Each P has a queue of runnable goroutines. An idle P steals work from a busy one, so all cores stay busy.',
                'Waiting on a channel, a mutex or `time.Sleep` parks the goroutine. It costs no thread while it waits.',
                'Network reads and writes go through the **netpoller** (epoll on Linux, kqueue on macOS). The goroutine is parked until the socket is ready. This is Go’s event loop, hidden inside the runtime.',
                'A system call that really blocks, such as reading a file, keeps its thread. The runtime gives that thread’s P to another thread, so other goroutines keep running.',
                'Since Go 1.14 the scheduler can preempt a goroutine in a tight loop, so one busy goroutine can’t take a core forever.',
                'A goroutine starts with a small stack of a few kilobytes that grows as needed. Starting thousands of them is normal.',
                'If every goroutine is blocked and none can wake up, the runtime stops with `fatal error: all goroutines are asleep - deadlock!`. A server always has a goroutine waiting on the network, so there a stuck goroutine just leaks quietly.',
            ],
            php: 'PHP-FPM gets concurrency from processes: 20 workers handle 20 requests. A worker waiting for MySQL does nothing else. In Go, one process handles all of them, and a goroutine waiting for Postgres lets others run on that thread.',
            node: 'Node has one JS thread and an event loop; you yield with `await`, and a long `for` loop blocks every request. Go has no `await`: any blocking call yields automatically, and a long loop occupies only one core while the others carry on.',
            compare: [
                { topic: 'Unit of work', php: 'A worker process', js: 'A callback or promise', go: 'A goroutine' },
                {
                    topic: 'Waiting for I/O',
                    php: 'The process waits',
                    js: '`await` returns control to the event loop',
                    go: 'The runtime parks the goroutine automatically',
                },
                {
                    topic: 'CPU-heavy loop',
                    php: 'Uses one worker',
                    js: 'Blocks every request',
                    go: 'Uses one core; other goroutines continue',
                },
                {
                    topic: 'Parallel',
                    php: 'Many processes',
                    js: 'No (except workers)',
                    go: 'Yes, up to `GOMAXPROCS` at once',
                },
                { topic: 'Event loop', php: 'None', js: 'Yours to respect', go: 'Inside the runtime: the netpoller' },
            ],
            diagram: {
                caption: 'Two cores, four goroutines',
                steps: [
                    {
                        code: 'err := task.Run(ctx, countProjects, countOpen, countOverdue, countDone)',
                        note: '`task.Run` starts four goroutines. Two Ps means two can run at once; the others wait in a queue.',
                        columns: [
                            {
                                title: 'P1',
                                boxes: [
                                    { name: 'countProjects', value: 'running', kind: 'running' },
                                    { name: 'countOverdue', value: 'queued', kind: 'value' },
                                ],
                            },
                            {
                                title: 'P2',
                                boxes: [
                                    { name: 'countOpen', value: 'running', kind: 'running' },
                                    { name: 'countDone', value: 'queued', kind: 'value' },
                                ],
                            },
                        ],
                    },
                    {
                        code: 'n, err := q.Count(ctx)   // sends SQL, waits for Postgres',
                        note: 'Both queries are sent. Their goroutines park on the netpoller, and the Ps pick up the queued goroutines.',
                        columns: [
                            {
                                title: 'P1',
                                boxes: [{ name: 'countOverdue', value: 'running', kind: 'running' }],
                            },
                            {
                                title: 'P2',
                                boxes: [{ name: 'countDone', value: 'running', kind: 'running' }],
                            },
                            {
                                title: 'Netpoller',
                                boxes: [
                                    { name: 'countProjects', value: 'waiting for socket', kind: 'gone' },
                                    { name: 'countOpen', value: 'waiting for socket', kind: 'gone' },
                                ],
                            },
                        ],
                    },
                    {
                        code: '// Postgres answers',
                        note: 'The sockets become readable. The parked goroutines go back on a run queue and finish. `task.Run` returns once all four are done.',
                        columns: [
                            {
                                title: 'P1',
                                boxes: [{ name: 'countProjects', value: 'running', kind: 'running' }],
                            },
                            {
                                title: 'P2',
                                boxes: [{ name: 'countOpen', value: 'running', kind: 'running' }],
                            },
                            {
                                title: 'Done',
                                boxes: [
                                    { name: 'countOverdue', value: 'returned', kind: 'value' },
                                    { name: 'countDone', value: 'returned', kind: 'value' },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure:
                'An AI adds `go sendWelcomeEmail(user)` to a handler “to make it faster”. Nothing waits for it, nothing reports its error, and when the server restarts during a deploy, the emails in flight are lost. A queued job would have retried.',
            example: `stats := DashboardStats{}
err := task.Run(ctx,
    func(ctx context.Context) error {   // goroutine 1
        n, err := projects.Count(ctx)   // parks while Postgres works
        stats.Projects = n              // each writes its own field: no race
        return err
    },
    func(ctx context.Context) error {   // goroutine 2, at the same time
        n, err := openTasks.Count(ctx)
        stats.Open = n
        return err
    },
)                                       // returns when both are done`,
            predictWhy:
                'An unbuffered channel is a handoff: `ch <- "job"` waits until another goroutine receives. So `main` parks, the worker runs and prints “waiting”, receives the job, prints it, and sends “done” back, which wakes `main`. The order is fixed because each step waits for the one before it.',
            quiz: [
                {
                    question: 'Three goroutines run in an order nobody can predict. What does this print?',
                    example: 'Example_parallelResults',
                    options: ['[0 10 20]', '[20 10 0]', 'It changes from run to run', '[0 0 0]'],
                    answer: 0,
                    why: 'The goroutines may run in any order, but each writes only its own index, and `wg.Wait()` waits for all of them before printing. Since Go 1.22 each loop iteration has its own `i`, so every goroutine sees a different value.',
                },
                {
                    question: 'This channel has a buffer of one. What happens?',
                    example: 'Example_bufferedDoesNotWait',
                    options: [
                        'sent without waiting\nqueued',
                        'fatal error: all goroutines are asleep - deadlock!',
                        'queued\nsent without waiting',
                    ],
                    answer: 0,
                    why: 'A send waits only when the buffer is full. There is room for one value, so the send returns at once and `main` receives it later. Without the buffer, this same code deadlocks.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

func main() {
	ch := make(chan string)
	ch <- "job"
	fmt.Println(<-ch)
}`,
                kind: 'runtime',
                error: `fatal error: all goroutines are asleep - deadlock!`,
                meaning:
                    'The send waits for a receiver, but the only goroutine that could receive is the one waiting. The runtime sees that nothing can ever wake up and stops the program.',
                fixes: [
                    {
                        title: 'Receive in another goroutine',
                        code: 'go func() { fmt.Println(<-ch) }()\nch <- "job"',
                        when: 'When one side produces and another consumes.',
                    },
                    {
                        title: 'Give the channel a buffer',
                        code: 'ch := make(chan string, 1)',
                        when: 'When you know how many values can be waiting, and the sender shouldn’t block.',
                    },
                ],
            },
            ref: {
                path: 'handlers/dashboard/dashboard.go',
                anchor: 'err := task.Run(ctx,',
                lines: 30,
                note: 'Several counts run in parallel goroutines. Each writes its own field of stats, and task.Run waits for all of them.',
            },
            hub: ['dashboard.stats', 'projects.export'],
            check: [
                'Who waits for this goroutine, and who sees its error?',
                'Can this goroutine block forever, for example on a channel nobody reads?',
                'Do parallel goroutines write to different variables, or to the same one?',
            ],
            recall: [
                {
                    question: 'What happens to the thread when a goroutine waits for a database response?',
                    answer: 'Nothing waits on it. The goroutine is parked on the netpoller and the thread runs other goroutines until the socket is ready.',
                },
                {
                    question: 'What does `GOMAXPROCS` control?',
                    answer: 'How many threads run Go code at the same time: the number of Ps. By default it is the number of CPUs, or the container’s CPU limit.',
                },
                {
                    question: 'Why doesn’t Go need `async`/`await`?',
                    answer: 'Blocking calls park the goroutine automatically, so ordinary-looking code already yields while it waits.',
                },
            ],
            change: {
                title: 'Watch the scheduler',
                steps: [
                    'Run `go test -C learn -run Example -v ./scheduler` to see the examples pass.',
                    'Run `GODEBUG=schedtrace=1000 go run . serve` and watch a line per second showing Ps, threads and queued goroutines.',
                    'Run `GOMAXPROCS=1 go test ./...` and notice the tests still pass: goroutines are concurrent even on one core.',
                ],
            },
            teach: 'Explain how one Go server can wait on a thousand database queries without a thousand threads.',
        },
        {
            id: 'memory',
            title: 'Stack, heap and the garbage collector',
            question: 'Does this value outlive the function that made it?',
            idea: 'The compiler decides where each value lives. Values that die with their function stay on the stack, which is free. Values that outlive it move to the heap, which the garbage collector cleans up.',
            why: 'You never free memory in Go, and returning a pointer to a local variable is safe. Knowing the rule helps you read performance advice and spot the real leaks: things still referenced.',
            model: [
                'Each goroutine has its own **stack**. A function’s locals live there and disappear when it returns. Stack memory costs almost nothing.',
                'The **heap** is shared by the whole process. A value goes there when it might be used after its function returns: its address is returned, stored somewhere longer-lived, or captured by a goroutine.',
                'The compiler decides this at build time with **escape analysis**. `&` or `new` don’t decide it. `go build -gcflags=-m` prints its decisions, such as `moved to heap: p`.',
                'Returning `&x` from a function is safe and common. The compiler moves `x` to the heap. There is no dangling pointer as in C.',
                'The **garbage collector** finds heap values nothing points to and frees them. It runs alongside your goroutines and pauses them only briefly.',
                '`GOGC` (default 100) starts a collection when the heap has grown by 100% since the last one. `GOMEMLIMIT` sets a soft memory limit, useful in containers.',
                'Fewer allocations means less work for the collector. That is why code sizes slices up front: `make([]int64, 0, len(rows))`.',
                'Go leaks are references kept alive: a package-level map that only grows, a goroutine blocked forever (its stack stays), or a small slice of a huge array.',
            ],
            php: 'PHP counts references and frees a value when the count hits zero, with a cycle collector for loops. At the end of each request everything is freed anyway, so leaks rarely matter. In a Go server nothing resets, so a slowly growing map grows until the process restarts.',
            node: 'V8 puts every object on the heap and uses a generational collector. Go keeps many values on the stack instead, and its collector does not move objects. Leaks look the same: something still holds a reference.',
            compare: [
                {
                    topic: 'Freeing memory',
                    php: 'Reference counting, plus everything at request end',
                    js: 'Generational GC',
                    go: 'Concurrent mark-and-sweep GC',
                },
                {
                    topic: 'Where values live',
                    php: 'The engine decides',
                    js: 'Objects on the heap',
                    go: 'The compiler decides: stack if possible, else heap',
                },
                {
                    topic: 'Return a reference to a local',
                    php: 'Fine',
                    js: 'Fine',
                    go: 'Fine; the value moves to the heap',
                },
                {
                    topic: 'Memory limit',
                    php: '`memory_limit` per request',
                    js: '`--max-old-space-size`',
                    go: '`GOMEMLIMIT` for the process',
                },
                {
                    topic: 'Typical leak',
                    php: 'Rare: requests reset',
                    js: 'Growing caches, listeners',
                    go: 'Growing maps, stuck goroutines',
                },
            ],
            diagram: {
                caption: 'Why returning &n is safe',
                steps: [
                    {
                        code: 'func newCounter() *int {\n    n := 0\n    return &n\n}',
                        note: 'At build time, the compiler sees that `&n` is returned, so `n` must outlive the call. It puts `n` on the heap.',
                        columns: [
                            {
                                title: 'newCounter’s stack',
                                boxes: [{ name: 'return value', value: '→ n', kind: 'pointer' }],
                            },
                            { title: 'Heap', boxes: [{ name: 'n', value: '0', kind: 'shared' }] },
                        ],
                    },
                    {
                        code: 'a := newCounter()\n*a++',
                        note: '`newCounter` has returned and its stack frame is gone, but `n` is on the heap, so `a` still points at it.',
                        columns: [
                            { title: 'Caller’s stack', boxes: [{ name: 'a', value: '→ n', kind: 'pointer' }] },
                            { title: 'Heap', boxes: [{ name: 'n', value: '1', kind: 'shared' }] },
                        ],
                    },
                    {
                        code: 'a = nil',
                        note: 'Nothing points at `n` any more. The next garbage collection finds it unreachable and frees it.',
                        columns: [
                            { title: 'Caller’s stack', boxes: [{ name: 'a', value: 'nil', kind: 'value' }] },
                            { title: 'Heap', boxes: [{ name: 'n', value: 'unreachable', kind: 'gone' }] },
                        ],
                    },
                ],
            },
            failure:
                'An AI adds a package-level `var seen = map[int64]time.Time{}` to remember which users were notified. Every user ever seen stays in memory. Weeks later the pod is killed for using too much memory, and restarts “fix” it.',
            example: `func activeProjectIDs(ctx context.Context, user *models.User) ([]int64, error) {
    rows, err := db.Select[row](ctx, \`select p.id from projects p ...\`)
    if err != nil {
        return nil, err
    }
    ids := make([]int64, 0, len(rows)) // one allocation, the right size
    for _, r := range rows {
        ids = append(ids, r.ID)        // never needs to grow
    }
    return ids, nil                    // ids outlives the call: it is on the heap
}`,
            predictWhy:
                '`testing.AllocsPerRun` counts heap allocations. In `onStack` the point is used and dropped inside the function, so it stays on the stack: 0. In `onHeap` its address is stored in the package variable `sink`, which outlives the call, so the compiler moves it to the heap: 1. `//go:noinline` keeps the compiler from merging the functions into the caller, which could change the result.',
            quiz: [
                {
                    question: '`newCounter` returns the address of its local variable. What does this print?',
                    example: 'Example_pointerOutlives',
                    options: ['2 1', '1 1', '3 3', 'It crashes: n is gone after newCounter returns'],
                    answer: 0,
                    why: 'Each call creates a new `n` on the heap, because its address escapes. `a` and `b` point at different counters, and both stay alive as long as something points at them.',
                },
                {
                    question: 'Both slices end up with the same items. What does this print?',
                    example: 'Example_preallocate',
                    options: ['true 5', 'true 8', 'false 5', 'true 0'],
                    answer: 0,
                    why: 'The results are equal; only the work differs. `grown` reallocated its backing array several times as it grew. `sized` asked for room for 5 up front, so its capacity is exactly 5 and `append` never copied.',
                },
            ],
            ref: {
                path: 'reports/reports.go',
                anchor: 'ids := make([]int64, 0, len(rows))',
                lines: 5,
                note: 'The slice is sized once from the row count, so append never reallocates. It is returned, so it lives on the heap.',
            },
            hub: ['reports.throughput', 'dashboard.stats'],
            check: [
                'Does any package-level map, slice or cache only ever grow?',
                'Can a goroutine here block forever and keep its memory?',
                'Is a slice built in a loop sized up front when its length is known?',
            ],
            recall: [
                {
                    question: 'Is it safe to return a pointer to a local variable in Go?',
                    answer: 'Yes. Escape analysis sees the pointer leave the function and puts the variable on the heap.',
                },
                {
                    question: 'Who decides whether a value lives on the stack or the heap?',
                    answer: 'The compiler, at build time, by escape analysis. `go build -gcflags=-m` shows its decisions.',
                },
                {
                    question: 'If Go has a garbage collector, how can a Go program leak memory?',
                    answer: 'By keeping references alive: a map that only grows, a goroutine blocked forever, or a small slice that keeps a huge array.',
                },
            ],
            change: {
                title: 'Ask the compiler',
                steps: [
                    'Run `go build -gcflags=-m ./reports 2>&1 | grep -v inlin` and find what “escapes to heap” and what is “moved to heap”.',
                    'Run `GODEBUG=gctrace=1 go run . serve`, load the dashboard a few times, and read one line per collection: heap sizes and pause times.',
                ],
            },
            teach: 'Explain why returning `&x` is safe in Go but dangerous in C, and what the garbage collector does with it later.',
        },
    ],
};
