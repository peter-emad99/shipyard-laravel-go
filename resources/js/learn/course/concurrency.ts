import type { Part } from './types';

export const concurrency: Part = {
    id: 'concurrency',
    title: 'Concurrency',
    summary: 'Doing many things at once, safely. Shipyard uses little of this directly, so practice matters more here.',
    lessons: [
        {
            id: 'goroutines',
            title: 'Goroutines',
            question: 'Who waits for this goroutine, and who sees its error?',
            idea: '`go f()` starts f and carries on. You must arrange to wait for it.',
            why: 'A server spends most of its time waiting on networks and disks. Goroutines let other work run while it waits.',
            model: [
                'Concurrency is dealing with several things. Parallelism is running them at the same instant on several cores.',
                'Go’s scheduler shares a few operating system threads among many goroutines. A blocked one gives up its place.',
                'For every goroutine, know who waits for it and how it ends. `sync.WaitGroup` does the waiting.',
            ],
            php: 'PHP-FPM gives each request its own process and memory. Goroutines share memory.',
            node: 'Node runs your code on one thread. Goroutines can truly run together, so shared data can race.',
            failure:
                'A handler starts a goroutine that waits forever on something that never comes. Memory grows with every request.',
            example: `var wg sync.WaitGroup
for i, id := range ids {
    wg.Go(func() {
        results[i] = fetch(id) // each writes its own slot
    })
}
wg.Wait()`,
            predictWhy:
                'They finish in another order, but each one writes its own index, and Wait comes before the read.',
            ref: {
                path: 'workflows/review_task.go',
                anchor: 'projectTask := run.Go(',
                lines: 28,
                note: 'The framework starts two steps together, and Wait collects each result.',
            },
            check: ['How does each goroutine end?', 'Who waits for it?', 'Do two of them write to the same variable?'],
            task: 'Make the calls overlap while keeping the results in order.',
            hints: ['`wg.Go` starts and counts.', 'Write to `results[i]`.'],
            quiz: [
                {
                    question: '100 goroutines add to one total. What does this print?',
                    example: 'Example_waitForAll',
                    options: ['5050', 'It changes from run to run', '0'],
                    answer: 0,
                    why: '`wg.Go` starts each goroutine and `wg.Wait` blocks until all 100 finish. The mutex makes the additions take turns, so none is lost. Without it, `go test -race` would report a data race.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"sync"
)

func work(id int, wg sync.WaitGroup) {
	defer wg.Done()
	fmt.Println("job", id)
}

func main() {
	var wg sync.WaitGroup
	for i := range 3 {
		wg.Add(1)
		go work(i, wg)
	}
	wg.Wait()
}`,
                kind: 'vet',
                error: `work passes lock by value: sync.WaitGroup contains sync.noCopy`,
                meaning:
                    '`work` gets a copy of the WaitGroup, so its `Done` changes the copy and `wg.Wait()` in `main` waits forever. `go vet` catches copies of sync types.',
                fixes: [
                    {
                        title: 'Use wg.Go',
                        code: `for i := range 3 {
	wg.Go(func() { work(i) })
}
wg.Wait()`,
                        when: 'Go 1.25 and later: no Add, no Done, nothing to pass.',
                    },
                    {
                        title: 'Pass a pointer',
                        code: `func work(id int, wg *sync.WaitGroup)`,
                        when: 'In older code.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What does `go f()` do?',
                    answer: 'Starts `f` in a new goroutine and continues at once. It doesn’t wait and gives no result back.',
                },
                {
                    question: 'How do you wait for several goroutines?',
                    answer: 'A `sync.WaitGroup` (`wg.Go` then `wg.Wait`), or a framework helper such as `task.Run`, which also collects the first error.',
                },
                {
                    question: 'What happens to goroutines still running when `main` returns?',
                    answer: 'They are stopped with the process.',
                },
            ],
            hub: ['tasks.review', 'dashboard.stats'],
            reader: true,
            teach: 'Explain concurrency and parallelism, and what causes a goroutine leak.',
            race: true,
        },
        {
            id: 'channels',
            title: 'Channels',
            question: 'Who sends, who receives, who closes, and who could be left waiting?',
            idea: 'A channel passes values between goroutines, and can make them wait for each other.',
            why: 'Handing a value over makes ownership clear: the sender stops using it and the receiver starts.',
            model: [
                'With no buffer, a send waits for a receive. With a buffer, it waits only when full.',
                'Only the sender closes, and only when no more values will be sent. A closed channel still delivers its buffered values; after that, a receive gives the zero value and `false`.',
                'Sending on a closed channel panics. A nil channel blocks forever.',
            ],
            php: 'There is no everyday equivalent. Picture a typed queue inside one process.',
            node: 'Like an async iterator that can make the producer wait.',
            diagram: {
                caption: 'A buffered channel with room for two',
                steps: [
                    {
                        code: `ch := make(chan int, 2)`,
                        note: 'An empty buffer with two slots.',
                        columns: [
                            {
                                title: 'Buffer',
                                boxes: [
                                    {
                                        name: 'slot 1',
                                        value: 'empty',
                                        kind: 'gone',
                                    },
                                    {
                                        name: 'slot 2',
                                        value: 'empty',
                                        kind: 'gone',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `ch <- 1
ch <- 2`,
                        note: 'Both sends find room and return at once.',
                        columns: [
                            {
                                title: 'Buffer',
                                boxes: [
                                    {
                                        name: 'slot 1',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: 'slot 2',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `ch <- 3`,
                        note: 'The buffer is full, so this sender is parked until someone receives.',
                        columns: [
                            {
                                title: 'Buffer',
                                boxes: [
                                    {
                                        name: 'slot 1',
                                        value: '1',
                                        kind: 'shared',
                                    },
                                    {
                                        name: 'slot 2',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                ],
                            },
                            {
                                title: 'Waiting',
                                boxes: [
                                    {
                                        name: 'sender',
                                        value: 'blocked on 3',
                                        kind: 'gone',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `v := <-ch   // v == 1`,
                        note: 'A receive takes the oldest value. That frees a slot, the parked sender puts 3 in, and it continues.',
                        columns: [
                            {
                                title: 'Buffer',
                                boxes: [
                                    {
                                        name: 'slot 1',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                    {
                                        name: 'slot 2',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                ],
                            },
                            {
                                title: 'Goroutines',
                                boxes: [
                                    {
                                        name: 'sender',
                                        value: 'running',
                                        kind: 'running',
                                    },
                                    {
                                        name: 'v',
                                        value: '1',
                                        kind: 'value',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `close(ch)`,
                        note: 'No more sends. Receivers still get 2 and 3, then the zero value with `ok == false`, and `range` loops end.',
                        columns: [
                            {
                                title: 'Buffer',
                                boxes: [
                                    {
                                        name: 'slot 1',
                                        value: '2',
                                        kind: 'shared',
                                    },
                                    {
                                        name: 'slot 2',
                                        value: '3',
                                        kind: 'shared',
                                    },
                                ],
                            },
                            {
                                title: 'State',
                                boxes: [
                                    {
                                        name: 'closed',
                                        value: 'true',
                                        kind: 'value',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure: 'A producer sends to a channel nobody reads any more. It blocks forever and leaks.',
            example: `out := make(chan int)
go func() {
    defer close(out)
    for _, n := range numbers {
        out <- n
    }
}()

for n := range out { // ends when closed
    fmt.Println(n)
}`,
            predictWhy: 'A buffered value survives close. After that, receives return the zero value and false.',
            ref: {
                path: 'handlers/projectexports/projectexports.go',
                anchor: 'ticker := time.NewTicker',
                lines: 2,
                note: 'A ticker sends the time on its channel, ticker.C.',
            },
            check: [
                'Who closes it?',
                'Can the sender get stuck when the receiver leaves?',
                'Is the buffer size a reason or a guess?',
            ],
            task: 'Produce squares in a goroutine, and add up a channel.',
            hints: ['`defer close(out)` inside the goroutine.', '`for n := range in`'],
            quiz: [
                {
                    question: 'A buffered channel, closed with values in it. What does this print?',
                    example: 'Example_closedChannel',
                    options: [
                        '2 3\n1\n2\n0 false',
                        '2 3\n1\n2\npanic: receive from closed channel',
                        '3 3\n1\n2\n0 false',
                    ],
                    answer: 0,
                    why: '`len` is the number of buffered values, `cap` the buffer size. A closed channel still delivers what it holds, then `range` ends. After that, receives return the zero value and `ok == false` at once.',
                },
                {
                    question: 'A goroutine sends squares and closes. What does this print?',
                    example: 'Example_producer',
                    options: ['14', '0 1 4 9', 'It deadlocks'],
                    answer: 0,
                    why: 'The goroutine sends 0, 1, 4 and 9, then closes the channel, which ends the `range`. Without `close`, the loop would wait forever and the program would deadlock.',
                },
            ],
            broken: {
                code: `package main

func main() {
	results := make(chan int, 1)
	close(results)
	results <- 1
}`,
                kind: 'runtime',
                error: `panic: send on closed channel`,
                meaning:
                    'Closing means “no more values”. Sending after that is a bug, so it panics. Only the sender should close, and only once it has finished.',
                fixes: [
                    {
                        title: 'Close from the sender, after the last send',
                        code: `go func() {
	defer close(results)
	for _, job := range jobs {
		results <- run(job)
	}
}()`,
                        when: 'With one sender.',
                    },
                    {
                        title: 'Close after all senders finish',
                        code: `wg.Wait()
close(results)`,
                        when: 'With several senders.',
                    },
                ],
            },
            recall: [
                {
                    question: 'When does a send on an unbuffered channel finish?',
                    answer: 'When a receiver takes the value. Both goroutines meet at that moment.',
                },
                {
                    question: 'Who should close a channel?',
                    answer: 'The sender, once it will send no more. Receivers never close.',
                },
                {
                    question: 'What does receiving from a closed channel return?',
                    answer: 'Remaining buffered values first, then the zero value with `ok == false`, immediately.',
                },
            ],
            hub: ['projects.export'],
            teach: 'Explain what closing a channel means, and who should do it.',
            race: true,
        },
        {
            id: 'selects',
            title: 'Select and timeouts',
            question: 'Which case can fire first, and what happens if none is ready?',
            idea: '`select` waits for whichever channel operation is ready first.',
            why: 'Real code waits for more than one thing: a result, a timeout, or the user leaving.',
            model: [
                'If several cases are ready, Go picks one at random. Don’t depend on their order.',
                '`default` makes it try once without waiting.',
                'Add `<-ctx.Done()` to anything that may wait a long time.',
            ],
            php: 'No common equivalent in a normal request.',
            node: 'Like `Promise.race`, but it can also send, and losing work must still be told to stop.',
            failure: 'A server-sent events loop has no `Done` case. It keeps polling for users who closed the tab.',
            example: `select {
case <-r.Done():
    return nil        // the browser left
case <-ticker.C:
    // time to check again
}`,
            predictWhy: 'The channel is empty at first, so default runs and fills it. The second turn can receive.',
            ref: {
                path: 'handlers/projectexports/projectexports.go',
                anchor: 'return web.StreamEvents(',
                note: 'Waits for the next tick or for the browser to leave.',
            },
            check: ['Can every wait end?', 'Does `default` inside a loop burn CPU?'],
            task: 'Wait for a value or cancellation, and try to take a slot without waiting.',
            hints: ['Two receive cases.', 'A send can be a case, with default for “full”.'],
            quiz: [
                {
                    question: 'Nothing has been sent. What does this print?',
                    example: 'Example_default',
                    options: ['nothing ready', 'fatal error: all goroutines are asleep - deadlock!', 'got'],
                    answer: 0,
                    why: 'With a `default` case, `select` never waits: if no other case is ready, `default` runs. Without it, this would block forever.',
                },
                {
                    question: 'One case can never fire, the context is already cancelled. What does this print?',
                    example: 'Example_cancelled',
                    options: ['user left the page', 'context canceled', 'It blocks forever'],
                    answer: 0,
                    why: 'Receiving from a nil channel blocks forever, so that case never fires. `ctx.Done()` is already closed, so its case runs. `context.Cause` returns the reason passed to `cancel`; `ctx.Err()` would say `context canceled`.',
                },
            ],
            recall: [
                {
                    question: 'What does `select` do when several cases are ready?',
                    answer: 'Picks one at random, so no case can starve the others.',
                },
                {
                    question: 'What does a `default` case change?',
                    answer: '`select` no longer waits. If nothing is ready, `default` runs immediately.',
                },
                {
                    question: 'Why do long-running loops select on `ctx.Done()`?',
                    answer: 'So they stop when the request is cancelled or times out, instead of working for nobody.',
                },
            ],
            hub: ['projects.export'],
            teach: 'Explain how select prevents a goroutine leak.',
            race: true,
        },
        {
            id: 'mutexes',
            title: 'Mutexes and data races',
            question: 'Which data is shared, and is every read and write of it guarded?',
            idea: 'When goroutines share data and one writes, something must make them take turns.',
            why: 'Even `n++` is read, add, write. Two goroutines can both read the old value, and one update is lost.',
            model: [
                'A data race is two goroutines touching the same memory at the same time, at least one writing, with nothing ordering them. The result can’t be trusted at all.',
                'A mutex protects data. Use a channel to hand data over, and a mutex to guard state that stays in place.',
                '`go test -race` finds only the races that actually happen while it runs. Lock around reads too.',
            ],
            php: 'Requests don’t share variables, so you needed this only in the database or cache.',
            node: 'Your code between awaits isn’t interrupted. Go code has no such protection.',
            failure:
                'A package-level map caches prices. Under load, two writes collide: the runtime may kill the server with `concurrent map writes`, or the data is silently wrong.',
            example: `type Hits struct {
    mu     sync.Mutex
    counts map[string]int
}

func (h *Hits) Get(page string) int { // pointer: never copy a mutex
    h.mu.Lock()
    defer h.mu.Unlock()
    return h.counts[page]
}`,
            predictWhy:
                'Each increment holds the lock, so none is lost. After Wait, the lock is free and TryLock succeeds.',
            ref: {
                path: 'jobs/middleware.go',
                anchor: 'func withoutOverlapping(',
                note: 'The same idea across machines: a cache lock. A Go mutex only covers one process.',
            },
            check: [
                'Is each access protected, including reads?',
                'Is the lock held during a slow call?',
                'Is a struct with a mutex copied?',
            ],
            task: 'Build a counter that 200 goroutines can use at once.',
            hints: ['Create the map while holding the lock.', 'Lock in both methods.'],
            quiz: [
                {
                    question: '200 goroutines increment an atomic counter. What does this print?',
                    example: 'Example_atomic',
                    options: ['200', 'It changes from run to run', 'A number below 200'],
                    answer: 0,
                    why: '`atomic.Int64.Add` is one indivisible operation, so no increment is lost. A plain `hits++` from 200 goroutines is a data race and can lose updates.',
                },
                {
                    question: '`once.Do` is called three times. What does this print?',
                    example: 'Example_once',
                    options: [
                        'loading config, call 0',
                        'loading config, call 0\nloading config, call 1\nloading config, call 2',
                        'loading config, call 2',
                    ],
                    answer: 0,
                    why: '`sync.Once` runs its function the first time `Do` is called and never again, even from other goroutines. `sync.OnceValue` covers the common “compute once, return it” case.',
                },
            ],
            broken: {
                code: `package main

import (
	"fmt"
	"sync"
)

type Counter struct {
	mu sync.Mutex
	n  int
}

func (c Counter) Inc() {
	c.mu.Lock()
	defer c.mu.Unlock()
	c.n++
}

func main() {
	var c Counter
	c.Inc()
	fmt.Println(c.n)
}`,
                kind: 'vet',
                error: `Inc passes lock by value: broken.Counter contains sync.Mutex`,
                meaning:
                    'A value receiver copies the struct, mutex included. Each call locks its own copy, so nothing is protected, and the increment is lost anyway.',
                fixes: [
                    {
                        title: 'Use a pointer receiver',
                        code: `func (c *Counter) Inc() {`,
                        when: 'For every method of a type that holds a mutex.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What is a data race?',
                    answer: 'Two goroutines touching the same memory at the same time, with at least one writing and nothing ordering them.',
                },
                {
                    question: 'How do you find data races?',
                    answer: 'Run tests with `go test -race`. It reports races that actually happen during the run.',
                },
                {
                    question: 'Why must a struct holding a mutex use pointer receivers?',
                    answer: 'Copying the struct copies the mutex, and a copied mutex protects nothing.',
                },
            ],
            hub: ['bg.batch'],
            teach: 'Explain when you would choose a mutex over a channel.',
            race: true,
        },
        {
            id: 'workers',
            title: 'Bounded workers and backpressure',
            question: 'What is the limit, and what happens to waiting work when the context ends?',
            idea: 'Limit how much runs at once, so a busy moment can’t exhaust everything.',
            why: 'Goroutines are cheap, but database connections and other people’s APIs are not.',
            model: [
                'A buffered channel can be a set of slots: send to take one, receive to give it back.',
                'When no slot is free, the producer waits. That waiting is backpressure, and it is healthy.',
                'A complete answer says how work is limited, canceled, waited for and reported when it fails.',
            ],
            php: 'The same reason you set a number of queue workers.',
            node: 'Like `p-limit` around a list of promises.',
            failure:
                'An import starts 50,000 goroutines that all want a database connection. Every other request times out.',
            example: `slots := make(chan struct{}, 10)
for _, job := range jobs {
    slots <- struct{}{} // waits when 10 are running
    wg.Go(func() {
        defer func() { <-slots }()
        process(job)
    })
}
wg.Wait()`,
            predictWhy:
                'One worker receives in order. Closing the channel ends its loop, and then it reports that it is done.',
            ref: {
                path: 'jobs/exports.go',
                anchor: 'func (WriteExport) JobOptions() queue.Options {',
                lines: 15,
                note: 'Here the queue provides limits, timeouts and retries for you.',
            },
            check: [
                'What is the limit, and why that number?',
                'Does cancellation stop new work?',
                'What happens to failures?',
            ],
            task: 'Build the bounded worker pipeline: a limit, cancellation, and no work left behind.',
            hints: [
                'Use a slots channel and a WaitGroup.',
                'Select between taking a slot and `ctx.Done()`, and check `ctx.Err()` first.',
                '`defer wg.Wait()` covers each return.',
            ],
            quiz: [
                {
                    question: 'A channel with two slots guards the work. What does this print?',
                    example: 'Example_semaphore',
                    options: ['true 10', 'false 10', 'true 2'],
                    answer: 0,
                    why: 'A goroutine puts a value into the two-slot channel before working and takes it out when done, so at most two work at once. All ten still finish.',
                },
                {
                    question: 'Workers finish in any order. What does this print?',
                    example: 'Example_resultsByIndex',
                    options: ['[1 4 9 16]', 'It changes from run to run', '[16 9 4 1]'],
                    answer: 0,
                    why: 'Each worker writes only its own index, so the results keep the input order with no locking.',
                },
            ],
            recall: [
                {
                    question: 'Why limit how many goroutines run at once?',
                    answer: 'Each one may hold a database connection, memory or an API quota. Without a limit, a burst of work exhausts them.',
                },
                {
                    question: 'How does a buffered channel act as a semaphore?',
                    answer: 'Its capacity is the limit: send to take a slot, receive to give it back. A full channel makes the next sender wait.',
                },
                {
                    question: 'Which framework helper runs work with a limit?',
                    answer: '`task.Map` and `task.Each` take a limit argument and stop on the first error.',
                },
            ],
            hub: ['projects.export', 'bg.batch'],
            teach: 'Explain backpressure, and what happens without it.',
            race: true,
        },
    ],
};
