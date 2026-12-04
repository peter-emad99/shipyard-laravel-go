import type { Part } from './types';

export const thinking: Part = {
    id: 'thinking',
    title: 'Thinking in Go',
    summary:
        'What idiomatic Go looks like, how Go programs are shaped without classes, and how to find your way in a codebase.',
    lessons: [
        {
            id: 'idioms',
            title: 'What idiomatic Go means',
            question: 'Is this the plain, obvious way to write it in Go, or a habit from another language?',
            idea: 'Idiomatic Go is plain: clear names, early returns, useful zero values, errors handled where they happen, and `gofmt` formatting.',
            why: 'Every Go codebase looks alike, so you can read the standard library, the framework and this app the same way. Code that fights the idioms is harder to read and review.',
            model: [
                '**Clear is better than clever.** A `for` loop beats a chain of helpers when it is easier to read.',
                '**Make the zero value useful.** `strings.Builder`, `sync.Mutex` and `bytes.Buffer` work without a constructor. Design your structs the same way.',
                '**Handle errors where they happen**, return early, and keep the happy path down the left edge.',
                '**Accept interfaces, return structs.** Take the smallest interface you need; return the concrete type.',
                '**Short names for short scopes.** `i`, `r`, `ctx`, `err` and one-letter receivers (`t *Task`) are normal. Exported names are full words.',
                '**No stutter, no `Get`.** `tasks.Store`, not `tasks.TaskStore`; `u.Name()`, not `u.GetName()`.',
                '**Comma ok.** `v, ok := m[k]`, `t, ok := x.(T)` and `v, ok := <-ch` all ask “was it there?”.',
                '**Doc comments start with the name**: `// Store creates a task…`. `gofmt` decides formatting, so nobody argues about it.',
            ],
            php: 'Laravel favors expressive helpers, facades and magic methods. Go favors explicit code: no facades, no magic `__get`, no hidden container calls. More lines, fewer surprises.',
            node: 'No promise chains, no `try/catch` around everything, no barrel files. Errors come back as values, and formatting is decided by `gofmt`, not a team config.',
            compare: [
                {
                    topic: 'Getter',
                    php: '`$user->getName()`',
                    js: '`user.getName()`',
                    go: '`u.Name()`, or just the field `u.Name`',
                },
                {
                    topic: 'Failure',
                    php: '`throw` / `try`',
                    js: '`throw` / `try`',
                    go: 'return an `error`; `if err != nil { return … }`',
                },
                {
                    topic: 'Defaults',
                    php: 'Constructor arguments',
                    js: 'Default parameters',
                    go: 'A useful zero value, or a `NewX` function',
                },
                {
                    topic: 'Formatting',
                    php: 'Pint, configurable',
                    js: 'Prettier, configurable',
                    go: '`gofmt`, no options',
                },
            ],
            failure:
                'An AI ports a PHP service to Go: `GetUserByIdOrFail`, a `UserRepositoryInterface` with one implementation, and `panic` for “not found”. It compiles, and every Go reader has to translate it back.',
            example: `func RenderView(r *web.Request, view string) *web.Response {
    user := models.CurrentUser(r)
    project, err := model.FromRoute[models.Project](r, "project")
    if err != nil {
        return web.Fail(err)              // handle it here, return early
    }

    if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
        return web.Fail(err)              // err exists only inside this if
    }
    ...                                   // the happy path stays at the left edge
}`,
            predictWhy:
                'A `strings.Builder` needs no constructor: its zero value is an empty builder ready for writes. A nil map can be read (you get zero values) and `len` is 0; only writing to it panics. Good Go types work the same way.',
            quiz: [
                {
                    question: 'A struct whose zero value has a sensible default. What does this print?',
                    example: 'Example_usefulZero',
                    options: ['0s 1s', '30s 1s', '30s 30s'],
                    answer: 1,
                    why: '`Options{}` leaves `Timeout` at 0, and the method treats 0 as “use the default”. Callers can write `Options{}` and get sensible behavior.',
                },
                {
                    question: 'Three comma-ok checks. What does this print?',
                    example: 'Example_commaOk',
                    options: ['false false false', 'false false true', 'true false false'],
                    answer: 0,
                    why: 'The key is missing, the value is a string not an int, and the channel is closed. The same `v, ok` shape answers all three questions.',
                },
            ],
            ref: {
                path: 'handlers/projects/projects.go',
                anchor: 'func RenderView(r *web.Request, view string) *web.Response {',
                lines: 20,
                note: 'Load, check the error, authorize, read the filters. Each failure returns early, so the happy path stays at the left edge.',
            },
            hub: ['projects.policy'],
            check: [
                'Does any name stutter (`tasks.TaskService`) or start with `Get`?',
                'Is there an interface with one implementation and no second user?',
                'Is the happy path at the left edge, with errors returned early?',
            ],
            recall: [
                {
                    question: 'What does “make the zero value useful” mean?',
                    answer: 'Design types so that `var x T` or `T{}` already works, with no constructor needed.',
                },
                {
                    question: 'Why “accept interfaces, return structs”?',
                    answer: 'Callers can pass anything with the methods you need, and they get the full concrete type back to use as they like.',
                },
                {
                    question: 'Why don’t Go teams argue about formatting?',
                    answer: '`gofmt` has no options, and every editor runs it on save.',
                },
            ],
            teach: 'Pick a function from this app and point out three Go idioms in it.',
        },
        {
            id: 'design',
            title: 'Programs without classes',
            question: 'Which package owns this, and how does it get what it depends on?',
            idea: 'Go programs are shaped by packages, plain structs and functions. Dependencies are passed in, not looked up.',
            why: 'With no classes, no inheritance and no magic container, you can follow any dependency by reading the code: it is a parameter, a field, or something set up at startup.',
            model: [
                'Organize packages by what they are about (`models`, `handlers/tasks`, `reports`), never `utils` or `helpers`.',
                'A constructor is just a function, conventionally `NewX`. It returns a ready value, often a pointer.',
                '**Functional options** (`NewServer(addr, WithTimeout(5*time.Second))`) give optional settings without a dozen constructor arguments.',
                'Dependency injection is passing values: a struct field such as `Scanner FileScanner`, or a function field such as `Now func() time.Time` that a test can replace.',
                'An interface belongs to the package that *uses* it. `services.FileScanner` exists because upload validation needs “something that can scan”.',
                'Packages can’t import each other in a circle. When two need each other, one exposes a function variable or interface and the other fills it in at startup, as `bootstrap/app.go` does in `init()`.',
                'Exported fields are fine. Go has no getters and setters by default; add methods only when they do work.',
            ],
            php: 'Laravel resolves dependencies from the container by type, often invisibly. Go has no automatic container in your code: `services.New` builds one plain struct at startup, and `services.From(ctx)` hands it back.',
            node: 'Close to plain Node modules with factory functions. There are no classes to extend, and a package’s exported names are its whole API.',
            compare: [
                {
                    topic: 'Construct',
                    php: '`new Server($addr)` or the container',
                    js: '`new Server(addr)` / `createServer()`',
                    go: '`NewServer(addr, opts...)`',
                },
                {
                    topic: 'Inject',
                    php: 'Constructor type hints, resolved by the container',
                    js: 'Pass arguments',
                    go: 'Pass arguments or set struct fields',
                },
                {
                    topic: 'Swap in tests',
                    php: '`$this->mock(...)` / `swap()`',
                    js: 'Mock modules',
                    go: 'Put a fake in the field or interface',
                },
                {
                    topic: 'Organize',
                    php: '`app/Http`, `app/Models`, `app/Services`',
                    js: 'Feature folders',
                    go: 'Packages by domain',
                },
            ],
            failure:
                'An AI adds `utils/helpers.go` with `FormatDate`, `HashToken` and `CanEdit`. Soon every package imports `utils`, `utils` needs `models`, and the build fails with an import cycle.',
            example: `type Services struct {
    Scanner  FileScanner     // an interface: tests can put a fake here
    Webhooks WebhookConfig   // plain config
}

func New(env *config.Env, _ *laravel.App) Services {  // built once at startup
    return Services{Scanner: SignatureScanner{}, ...}
}

func From(ctx context.Context) *Services {            // read back in handlers
    return laravel.ServicesOf[*Services](ctx)
}`,
            predictWhy:
                '`NewServer` starts from defaults, then applies each option in order. Each option is a closure that changes the server. With no options the default 30s stays; `WithTimeout` overrides it.',
            quiz: [
                {
                    question: 'One function, two different readers. What does this print?',
                    example: 'Example_acceptInterfaces',
                    options: ['5 2', 'compile error: wrong argument type', '5 0'],
                    answer: 0,
                    why: '`countBytes` asks only for an `io.Reader`. `*strings.Reader` and `*bytes.Buffer` both have a `Read` method, so both fit without knowing about each other.',
                },
                {
                    question: 'The clock is a field. What does this print?',
                    example: 'Example_injectDependency',
                    options: ['Good morning', 'Good afternoon', 'It depends on when you run it'],
                    answer: 0,
                    why: 'The greeter calls whatever function is in `Now`. The test passes one that always returns 9:00, so the result is fixed. That is dependency injection without a container.',
                },
            ],
            ref: {
                path: 'services/services.go',
                anchor: 'func New(env *config.Env, _ *laravel.App) Services {',
                lines: 18,
                note: 'All app services built once, as one plain struct. Handlers get it back with services.From(ctx).',
            },
            hub: ['tasks.scanner', 'app.bootstrap'],
            check: [
                'Is there a `utils`, `common` or `helpers` package growing?',
                'Can a test replace this dependency without touching global state?',
                'Is the interface declared next to the code that uses it?',
            ],
            recall: [
                {
                    question: 'How does a Go program do dependency injection?',
                    answer: 'By passing values: function arguments, struct fields, or one services struct built at startup.',
                },
                {
                    question: 'What is the functional options pattern?',
                    answer: 'A constructor taking `...Option`, where each option is a function that changes the value being built.',
                },
                {
                    question: 'How do you break an import cycle between two packages?',
                    answer: 'Move the shared piece to a third package, or have one expose an interface or function variable that the other sets at startup.',
                },
            ],
            change: {
                title: 'Follow a dependency',
                steps: [
                    'Open `bootstrap/app.go` and read the `init()` function at the top.',
                    'Find where `actions.OnReviewEntered` is declared and where it is called.',
                    'Explain why `actions` can’t simply import `workflows` instead.',
                ],
            },
            teach: 'Explain how a handler in this app gets the file scanner, and how a test could replace it.',
        },
        {
            id: 'readingcode',
            title: 'Reading an unfamiliar Go codebase',
            question: 'Where does this program start, and what are its main types?',
            idea: 'Start at `go.mod` and `main`, read the types before the functions, then follow calls with go-to-definition.',
            why: 'Go code has no hidden wiring: no annotations, no autoloading, no magic methods. Everything a function uses is imported, passed in, or declared in its package, so you can always follow it.',
            model: [
                '`go.mod` names the module and its dependencies. `main.go` (or `cmd/<name>/main.go`) is where execution starts.',
                'In a framework app, find the setup: here `bootstrap/app.go` lists routes, middleware, jobs, listeners and the schedule.',
                'Read **types first**. A package’s structs and interfaces tell you what it is about; the functions are what it does.',
                'Follow calls with your editor’s go-to-definition (gopls). It works for the standard library and the framework too.',
                '`go doc pkg Name` prints documentation in the terminal; `go doc -src pkg Name` prints the source.',
                'Look for `init()` functions and package variables: they run at startup, before `main`.',
                'Function types with methods, like `http.HandlerFunc`, are common. A function can be converted to the type and gain its methods.',
                'Tests are documentation: `*_test.go` files show how code is meant to be called.',
            ],
            php: 'In Laravel you start at `routes/` and the service providers, and some wiring happens by convention. In Go every connection is written down: route → handler function → the calls it makes.',
            node: 'Like starting at `package.json` and the entry file, but every import is an explicit path, and editors can jump to any definition without guessing at runtime types.',
            compare: [
                {
                    topic: 'Entry point',
                    php: '`public/index.php`, then providers',
                    js: '`"main"` in package.json',
                    go: '`func main()` in package main',
                },
                {
                    topic: 'Wiring',
                    php: 'Providers, facades, conventions',
                    js: 'Imports and config',
                    go: '`bootstrap/app.go` and plain function calls',
                },
                {
                    topic: 'Docs in the terminal',
                    php: '`php artisan` help',
                    js: 'README / TS types',
                    go: '`go doc pkg Name`',
                },
                {
                    topic: 'Jump to code',
                    php: 'Often lands on a facade',
                    js: 'Works for typed code',
                    go: 'Always works: everything is static',
                },
            ],
            failure:
                'You try to understand the app by opening files at random and get lost in handlers. Starting from `bootstrap/app.go` and `routes/web.go` would have given you the map in two files.',
            example: `func main() {
    laravel.Run(bootstrap.Options())   // 1. start here
}

func Options() laravel.Options {       // 2. the map of the app
    return laravel.Options{
        Routes: laravel.Routes{Web: routes.Web, API: routes.API, ...},
        Middleware: ...,
    }
}

route.Get("/language/{lesson}", golessons.Show)  // 3. a route names its handler`,
            predictWhy:
                '`Handler` is a function type with a method, like `http.HandlerFunc`. `strings.ToUpper` has the same shape, so it can be passed as a `Handler`. Each `logged` wraps the next one, so the output is wrapped twice: `[[GO]]`.',
            quiz: [
                {
                    question: '`err` appears on the left of two `:=`. What does this print?',
                    example: 'Example_redeclare',
                    options: ['1 0 true disk full', '1 0 false disk full', 'compile error: no new variables'],
                    answer: 0,
                    why: '`:=` needs at least one new name on the left. `b` is new, so `err` is reused and simply assigned. It is the same variable, at the same address.',
                },
            ],
            ref: {
                path: 'bootstrap/app.go',
                anchor: 'func Options() laravel.Options {',
                lines: 25,
                note: 'The map of the whole app: routes, middleware and everything else main starts.',
            },
            hub: ['app.bootstrap'],
            check: [
                'Do you know where execution starts and what runs before it?',
                'Can you name the main types of the package you are reading?',
                'For each call you don’t understand, did you jump to its definition?',
            ],
            recall: [
                {
                    question: 'Where do you start reading a Go application?',
                    answer: '`go.mod` for the module, `main` for the entry point, then the setup it calls, here `bootstrap.Options()`.',
                },
                {
                    question: 'What runs before `main`?',
                    answer: 'Package-level variable initializers and `init()` functions, dependencies first.',
                },
                {
                    question: 'How do you read a function’s docs without leaving the terminal?',
                    answer: '`go doc package Name`, and `go doc -src` for its source.',
                },
            ],
            change: {
                title: 'Trace one request',
                steps: [
                    'Start at `main.go`, then `bootstrap/app.go`, then `routes/web.go`.',
                    'Find the route for `/projects/{project}` and jump to its handler.',
                    'Follow every call in the handler one level deep and write down what each returns.',
                ],
            },
            teach: 'Describe the path from `main` to the handler that renders `/language`.',
            reader: true,
        },
    ],
};
