import type { Part } from './types';

export const behavior: Part = {
    id: 'behavior',
    title: 'Behavior',
    summary: 'How Go replaces classes: methods, composition, small interfaces and named types.',
    lessons: [
        {
            id: 'methods',
            title: 'Methods and receivers',
            question: 'Does this method change the value, or a copy of it?',
            idea: 'A method is a function with a receiver. The receiver decides whether it works on a copy.',
            why: 'Data and behavior can stay separate types of declaration, and the signature shows whether a method may change its value.',
            model: [
                '`func (t Task)` gets a copy. `func (t *Task)` gets the address and can change the original.',
                'Go adds the `&` for you when you call a pointer method on a variable.',
                'As a rule, give one type one kind of receiver. Choose pointers if any method changes it or it holds a mutex.',
            ],
            php: 'The receiver is `$this`, but you name it and choose whether it is a copy.',
            node: 'Like `this`, but it never changes depending on how the function is called.',
            failure: 'An `Add` method with a value receiver appends to a copy. Nothing fails, and the item is lost.',
            example: `func (t Task) IsDone() bool {                 // only reads
    return t.Status == StatusDone || t.CompletedAt != nil
}

func (t *Task) Creating(_ context.Context) error { // changes t
    if t.Status == "" {
        t.Status = StatusTodo
    }
    return nil
}`,
            predictWhy: '`addToCopy` increments a copy. `add` receives the address, so it changes `c`.',
            ref: {
                path: 'models/task.go',
                anchor: 'func (t *Task) Creating(',
                note: 'A model hook that fills in defaults, so it needs a pointer receiver.',
            },
            check: ['Does a value receiver try to change a field?', 'Is a type with a mutex ever copied?'],
            task: 'Fix a checklist whose items disappear, then finish its progress.',
            hints: ['Change one receiver.', 'Guard `done` with `len(c.items)`.'],
            quiz: [
                {
                    question: 'One value receiver, one pointer receiver. What does this print?',
                    example: 'Example_receivers',
                    options: ['1\n2', '0\n1', '1\n1'],
                    answer: 1,
                    why: '`IncCopy` has a value receiver, so it increments a copy. `Inc` has a pointer receiver; Go takes `&c` for you because `c` is a variable.',
                },
                {
                    question: '`show := c.Show` saves a method to call later. What does it print?',
                    example: 'Example_methodValue',
                    options: ['count: 5', 'count: 1', 'count: 0'],
                    answer: 1,
                    why: 'With a value receiver, the method value copies `c` when `c.Show` is evaluated. Later changes to `c` don’t reach that copy. With a pointer receiver it would print 5.',
                },
            ],
            broken: {
                code: `package main

type Incrementer interface{ Inc() }

type Counter struct{ n int }

func (c *Counter) Inc() { c.n++ }

func main() {
	var c Counter
	var i Incrementer = c
	i.Inc()
}`,
                kind: 'compile',
                error: `Counter does not implement Incrementer (method Inc has pointer receiver)`,
                meaning:
                    '`Inc` belongs to `*Counter`, not `Counter`. A plain `Counter` would be copied into the interface and `Inc` would change the copy, so Go rejects it.',
                fixes: [
                    {
                        title: 'Store a pointer',
                        code: `var i Incrementer = &c`,
                        when: 'When the method needs to change the value.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What is a receiver?',
                    answer: 'The parameter before the method name, such as `(t *Task)`. It is the value the method is called on.',
                },
                {
                    question: 'When must the receiver be a pointer?',
                    answer: 'When the method changes the value, or the type holds something that must not be copied, like a mutex.',
                },
                {
                    question: 'Why does Go let you call a pointer method on a plain variable?',
                    answer: 'Because the variable has an address, Go writes `(&c).Inc()` for you. It can’t do that for a value inside an interface or a map.',
                },
            ],
            hub: ['events.flow', 'tasks.complete'],
            reader: true,
            teach: 'Explain how you choose between a value and a pointer receiver.',
        },
        {
            id: 'embedding',
            title: 'Embedding instead of inheritance',
            question: 'Where does this field or method really come from?',
            idea: 'Embedding puts one struct inside another and promotes its fields and methods.',
            why: 'Inheritance ties types together. Composition lets you reuse behavior while each part stays what it was.',
            model: [
                'Writing a type without a field name embeds it. `member.Name` then means `member.User.Name`.',
                'The outer type may define its own method with the same name. The inner one is still at `member.User.Label()`.',
                'The inner type never knows about the outer one. There is no virtual call back up.',
            ],
            php: 'Looks like `extends` or a trait, but there is no parent class and no overriding from the inside.',
            node: 'Closer to holding an object and forwarding its methods than to `class extends`.',
            failure: 'Someone “overrides” a method and expects the embedded code to call it. It keeps calling its own.',
            example: `type ProjectMember struct {
    User                // embedded
    Join Membership
}

member.Name      // promoted from User
member.Join.Role // a normal field`,
            predictWhy:
                '`Speak` belongs to `animal` and only knows `animal.Sound`. `dog.Sound` doesn’t replace it there.',
            ref: {
                path: 'models/project.go',
                anchor: 'type ProjectMember struct {',
                note: 'A member is a user plus its row in the pivot table.',
            },
            check: [
                'Does embedding expose methods or JSON fields you didn’t intend?',
                'Would a plain named field be clearer?',
            ],
            task: 'Embed a user in a member and build on its label.',
            hints: ['Delete the field name, keep the type.', 'Call `m.User.Label()`.'],
            quiz: [
                {
                    question: '`Post` embeds `Base` and declares its own `Name`. What does this print?',
                    example: 'Example_promoted',
                    options: ['7 base base', '7 post base', 'compile error: ambiguous selector'],
                    answer: 1,
                    why: '`ID` and `Name` are promoted from `Base`, but `Post` declares its own `Name`, which wins at the outer level. `p.Base.Name()` still reaches the embedded one.',
                },
                {
                    question:
                        '`Hello` is defined on `Base` and calls `b.Name()`. Called on a `Post`, what does it print?',
                    example: 'Example_notInheritance',
                    options: ['hello from post', 'hello from base'],
                    answer: 1,
                    why: 'Embedding is not inheritance. `p.Hello()` is shorthand for `p.Base.Hello()`, and inside it `b` is a `Base`, so `b.Name()` is `Base.Name`. There is no virtual dispatch; use an interface for that.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

type Timestamps struct{ ID int64 }
type Owner struct{ ID int64 }

type Project struct {
	Timestamps
	Owner
}

func main() {
	var p Project
	fmt.Println(p.ID)
}`,
                kind: 'compile',
                error: `ambiguous selector p.ID`,
                meaning:
                    'Both embedded structs promote an `ID` at the same depth, so Go can’t choose. It reports this only where you use the name.',
                fixes: [
                    {
                        title: 'Name the path',
                        code: `p.Owner.ID`,
                        when: 'When you mean one of them.',
                    },
                    {
                        title: 'Declare the field on the outer struct',
                        code: `type Project struct {
	Timestamps
	Owner
	ID int64
}`,
                        when: 'When the outer type has its own ID. Outer fields win.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What does embedding a struct do?',
                    answer: 'Puts it inside as a field named after its type, and promotes its fields and methods so you can use them directly.',
                },
                {
                    question: 'Is embedding inheritance?',
                    answer: 'No. A promoted method still runs on the embedded value and can’t call the outer type’s methods.',
                },
                {
                    question: 'What happens when two embedded types have the same field?',
                    answer: 'Using it without a path is a compile error, `ambiguous selector`. A field on the outer type wins over both.',
                },
            ],
            hub: ['projects.members'],
            teach: 'Explain why embedding is not inheritance, with the animal example.',
        },
        {
            id: 'interfaces',
            title: 'Interfaces',
            question: 'Which concrete types fit here, and what is the smallest set of methods the code needs?',
            idea: 'An interface lists methods. Any type that has them fits, without saying so.',
            why: 'The code that needs a behavior describes it. The type that provides it doesn’t need to know, so packages stay independent.',
            model: [
                'Define a small interface where it is used. Return concrete types.',
                'An interface value holds two things: a type and a value. It is nil only when both are empty.',
                'Because `*T` has pointer methods and `T` doesn’t, sometimes only `&x` fits.',
            ],
            php: 'No `implements`. You don’t need a service container to swap one implementation for another.',
            node: 'Like structural typing in TypeScript, but checked for real values and present at runtime.',
            diagram: {
                caption: 'An interface holds a type and a value',
                steps: [
                    {
                        code: `var p *NotFound = nil`,
                        note: 'A nil pointer of type `*NotFound`.',
                        columns: [
                            {
                                title: 'Variables',
                                boxes: [
                                    {
                                        name: 'p',
                                        value: 'nil',
                                        kind: 'value',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `var err error = p`,
                        note: 'Storing it in an interface records both the type and the value. The type is set, so `err != nil`, even though the pointer inside is nil.',
                        columns: [
                            {
                                title: 'Variables',
                                boxes: [
                                    {
                                        name: 'p',
                                        value: 'nil',
                                        kind: 'value',
                                    },
                                    {
                                        name: 'err',
                                        value: 'type *NotFound, value nil',
                                        kind: 'pointer',
                                    },
                                ],
                            },
                        ],
                    },
                    {
                        code: `var err error = nil`,
                        note: 'A real nil interface has no type and no value. This is what `return nil` gives a caller.',
                        columns: [
                            {
                                title: 'Variables',
                                boxes: [
                                    {
                                        name: 'err',
                                        value: 'type none, value nil',
                                        kind: 'gone',
                                    },
                                ],
                            },
                        ],
                    },
                ],
            },
            failure:
                'A function returns a nil `*MyError` as `error`. The caller’s `err != nil` is true and a success is treated as a failure.',
            example: `type FileScanner interface {
    Scan(ctx context.Context, name string, data []byte) error
}

type SignatureScanner struct{}

func (SignatureScanner) Scan(...) error { ... } // it fits`,
            predictWhy:
                'The interface holds the type `*missing` with a nil value. Its type isn’t empty, so it isn’t nil. Return a plain `nil` instead.',
            ref: {
                path: 'services/services.go',
                anchor: 'type FileScanner interface {',
                lines: 20,
                note: 'The scanner fits only because it has the right Scan method.',
            },
            check: [
                'Is the interface small and defined by its user?',
                'Is a typed nil returned as an `error`?',
                'Is there an interface with only one use and no test fake?',
            ],
            task: 'Write code that only needs a Notifier, and a recorder that fits it.',
            hints: ['Return the first error immediately.', 'Append the name in `Notify`.'],
            quiz: [
                {
                    question: '`Status` has a `String()` method. What does `fmt.Println` print?',
                    example: 'Example_stringer',
                    options: ['1 1', 'done 1', 'done done', 'open 1'],
                    answer: 1,
                    why: '`fmt` checks whether a value satisfies `fmt.Stringer`. `Status` has a `String() string` method, so it fits without saying so. `int(...)` converts to a plain int, which has no method.',
                },
                {
                    question: 'A nil pointer stored in an `error`. What does this print?',
                    example: 'Example_nilInterface',
                    options: ['true true', 'true false', 'false false'],
                    answer: 1,
                    why: 'An interface holds a type and a value. `err` holds type `*NotFound` with a nil pointer, so the interface itself is not nil. Return a literal `nil` for “no error”, never a typed nil pointer.',
                },
            ],
            broken: {
                code: `package main

type Notifier interface {
	Notify(message string) error
}

type Logger struct{}

func (Logger) Log(message string) {}

func main() {
	var n Notifier = Logger{}
	_ = n
}`,
                kind: 'compile',
                error: `Logger does not implement Notifier (missing method Notify)`,
                meaning:
                    'A type fits an interface when it has every method, with the same name and signature. A similar method doesn’t count. The check happens at compile time.',
                fixes: [
                    {
                        title: 'Add the method',
                        code: `func (Logger) Notify(message string) error {
	return nil
}`,
                        when: 'When the type really should be a notifier.',
                    },
                    {
                        title: 'Assert it next to the type',
                        code: `var _ Notifier = Logger{}`,
                        when: 'To make the intent visible and fail early.',
                    },
                ],
            },
            recall: [
                {
                    question: 'How does a type say it implements an interface?',
                    answer: 'It doesn’t. Having the methods is enough; the compiler checks wherever the value is used as the interface.',
                },
                {
                    question: 'Where should an interface usually be declared?',
                    answer: 'Where it is used, by the code that needs it, with only the methods that code calls.',
                },
                {
                    question: 'Why can an `error` holding a nil pointer be non-nil?',
                    answer: 'An interface value is nil only when both its type and value are nil. A typed nil pointer sets the type.',
                },
            ],
            hub: ['tasks.scanner'],
            reader: true,
            teach: 'Explain why a typed nil pointer inside an interface is not nil.',
        },
        {
            id: 'namedtypes',
            title: 'Named types and type switches',
            question: 'What does this type add on top of string or int, and which cases does the switch handle?',
            idea: 'A new type over a string or int gives it a name, methods and compiler protection.',
            why: 'A status and a title are both text, but mixing them up is a bug. Distinct types make the mix-up fail to compile.',
            model: [
                '`type Status string` is a new type. You convert with `Status(text)`, and that does not validate.',
                'A type assertion `v, ok := x.(T)` asks what an interface holds. Without `ok`, a wrong guess panics.',
                'A type switch asks several of these questions in order.',
            ],
            php: 'Closest to a backed enum, but Go doesn’t limit it to the listed cases.',
            node: 'Like a branded type in TypeScript. The type switch is `typeof` / `instanceof` with real narrowing.',
            failure:
                'A request sends status “banana”. `TaskStatus(form.Status)` accepts it, so without validation it reaches the database.',
            example: `type TaskStatus string

const (
    StatusTodo TaskStatus = "todo"
    StatusDone TaskStatus = "done"
)

status := TaskStatus(form.Status) // a conversion, not a check`,
            predictWhy:
                'The value’s type is `role`, not `string`, even though it is built on one. Converting “banana” is allowed.',
            ref: {
                path: 'models/task.go',
                anchor: 'type TaskStatus string',
                lines: 17,
                note: 'Two string-based types that can’t be mixed up.',
            },
            check: ['Was outside input validated before converting?', 'Do type assertions use the `ok` form?'],
            task: 'Parse a status safely, then describe any value with a type switch.',
            hints: ['Switch on the converted value.', '`switch v := value.(type)`'],
            quiz: [
                {
                    question: 'A type switch over four values. What does this print?',
                    example: 'Example_typeSwitch',
                    options: [
                        'int 42\ntext hi\nnothing\nother float64',
                        'int 41\ntext hi\nnothing\nother float64',
                        'int 42\ntext hi\nother <nil>\nother float64',
                    ],
                    answer: 0,
                    why: 'In each single-type case, `v` has that type, so `v+1` is int arithmetic. A nil interface matches `case nil`. A case listing two types keeps `v` as `any`.',
                },
                {
                    question: '`Minutes` is built on `int` and has a `String` method. What does this print?',
                    example: 'Example_conversion',
                    options: ['90 91', '90m 91', '90m 91m', 'compile error: cannot use raw as Minutes'],
                    answer: 1,
                    why: '`Minutes(raw)` converts explicitly; Go never does it for you. `m` prints through its `String` method. `int(m)` drops the type and its methods.',
                },
            ],
            broken: {
                code: `package main

import "fmt"

type Status string
type Priority string

func main() {
	s := Status("high")
	p := Priority("high")
	fmt.Println(s == p)
}`,
                kind: 'compile',
                error: `invalid operation: s == p (mismatched types Status and Priority)`,
                meaning:
                    'Two types built on `string` are still different types. That is the point: the compiler stops you mixing a status with a priority.',
                fixes: [
                    {
                        title: 'Convert when you really mean it',
                        code: `string(s) == string(p)`,
                        when: 'Rarely. Usually the mismatch is the bug.',
                    },
                ],
            },
            recall: [
                {
                    question: 'What does `type TaskStatus string` give you?',
                    answer: 'A new type stored as a string, with its own methods. The compiler won’t mix it with plain strings or other string types without a conversion.',
                },
                {
                    question: 'Why can you compare a `TaskStatus` to `"done"` without converting?',
                    answer: '`"done"` is an untyped constant, which takes the type it is used with.',
                },
                {
                    question: 'What does `switch v := x.(type)` do?',
                    answer: 'Branches on the dynamic type inside an interface. In each single-type case, `v` has that type.',
                },
            ],
            hub: ['tasks.edit', 'tasks.review'],
            teach: 'Explain what a Go named string type guarantees and what it doesn’t.',
        },
    ],
};
