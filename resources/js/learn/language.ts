import type { CodeRef } from './source';

export interface Concept {
    id: string;
    title: string;
    idea: string;
    explain: string[];
    php: string;
    example: string;
    check: string[];
    ref: CodeRef;
}

export interface Chapter {
    id: string;
    title: string;
    summary: string;
    concepts: Concept[];
}

export interface Exercise {
    title: string;
    code: string;
    question: string;
    answer: string;
}

export const language = {
    name: 'Go',
    code: 'go',
    book: { label: 'Effective Go', href: 'https://go.dev/doc/effective_go' },
    intro: 'Enough Go to read this Shipyard app fluently and review code an AI wrote. Learn how Go thinks, what the compiler and `go vet` guarantee, and what still needs your judgment.',
};

export const mindset: { title: string; text: string }[] = [
    {
        title: 'Structs + functions, no inheritance',
        text: 'A `struct` holds fields and methods attach to it directly (`func (t Task) IsDone() bool`). Behavior is shared via small interfaces rather than class hierarchies.',
    },
    {
        title: 'Errors are values, not exceptions',
        text: 'Functions return `(value, error)` instead of throwing. You see every failure path right where it happens (`if err != nil { return web.Fail(err) }`).',
    },
    {
        title: 'Capital letter = exported',
        text: 'There are no `public` / `private` keywords. Anything starting with an uppercase letter (`UpdateTask`, `Title`) is visible to other packages; lowercase stays package-private.',
    },
    {
        title: 'One binary serves every request',
        text: 'Unlike PHP-FPM, the Go process boots once and runs thousands of concurrent goroutines. Never store per-request user state in package-level globals—pass `context.Context`.',
    },
    {
        title: 'Explicit pointers & zero values',
        text: 'Every Go type has a usable zero value (`0`, `""`, `false`). A pointer (`*string`, `*int64`, `*time.Time`) explicitly represents “optional / nullable” or “mutate this in place”.',
    },
    {
        title: 'No hidden magic at runtime',
        text: 'No lazy-loading proxies, no magic `__get` attributes, and no string controller names. If a handler compiles, every route, field pointer, and policy signature matches.',
    },
];

export const compilerChecks = [
    'Every variable, parameter, and return type matches across packages',
    'Unused imports and unused local variables fail the build immediately',
    'Route handler signatures and `auth.Ability[models.User]` types match',
    'Field pointers in `rule.Field(&f.Title, ...)` refer to real struct fields',
    'Generic queries (`model.Query[models.Task]`) return exact typed slices',
    'Interface satisfaction (e.g. `services.FileScanner`, `web.Responder`) is verified',
];

export const yourChecks = [
    'Did the handler check `auth.Authorize` before reading or mutating?',
    'Could a nullable pointer (`*int64`, `*date.Date`) be `nil` before dereferencing `*ptr`?',
    'Was an `err` silently ignored with `_` or forgotten on a write?',
    'Are multi-table writes wrapped in `db.Transaction`?',
    'Does any `json:"..."` tag accidentally expose a secret column (use `json:"-"`)?',
    'Does a query run inside a `for` loop (N+1) instead of `.With(...)` or `db.In(...)`?',
];

export const chapters: Chapter[] = [
    {
        id: 'data',
        title: 'Structs, pointers & tags',
        summary:
            'Start reading any Go file at its structs—their fields and tags tell you the database columns, JSON shape, and relationships.',
        concepts: [
            {
                id: 'struct',
                title: 'Structs and struct tags',
                idea: 'A struct is a fixed set of typed fields; backtick tags carry metadata for JSON, SQL, and relationships.',
                explain: [
                    '`json:"title"` controls the JSON key sent to Inertia/React. `json:"-"` hides sensitive columns completely.',
                    '`model:"belongs_to,foreign_key=owner_id"` tells Laravel for Go how to eager-load a relationship.',
                    'Uppercase fields are exported (and visible to `encoding/json`); lowercase fields stay internal.',
                ],
                php: 'Like a PHP class with typed properties and PHP 8 attributes, minus inheritance and magic getters.',
                example: `type Project struct {
    ID            int64                  \`json:"id"\`
    Name          string                 \`json:"name"\`
    WebhookSecret crypt.Encrypted[string] \`json:"-"\`
    Owner         *User                  \`json:"owner,omitzero" model:"belongs_to,foreign_key=owner_id"\`
}`,
                check: [
                    'Are secrets (`Password`, `WebhookSecret`, `APITokenHash`) tagged `json:"-"`?',
                    'Does a nullable column use a pointer (`*time.Time`, `*int64`) instead of a plain value?',
                ],
                ref: {
                    path: 'models/project.go',
                    anchor: 'type Project struct {',
                    note: 'A Laravel for Go model struct with JSON and relationship tags.',
                },
            },
            {
                id: 'pointers',
                title: 'Pointers (*T and &x) for nullability & mutation',
                idea: '`&x` takes a pointer to `x`; `*T` is a pointer type that can be `nil` or point to a `T`.',
                explain: [
                    'Go passes values by copy. Passing `&task` lets `model.Create(r, &task)` fill in `task.ID` and timestamps.',
                    'A pointer field like `AssigneeID *int64` means “nullable column”: `nil` becomes SQL `NULL`.',
                    'Always check `if task.AssigneeID != nil` before reading `*task.AssigneeID`—dereferencing `nil` panics.',
                ],
                php: 'Combines PHP’s `?int` nullability and `&$ref` pass-by-reference into one explicit syntax.',
                example: `if task.AssigneeID != nil {
    assigneeID := *task.AssigneeID
    notify(ctx, assigneeID)
}`,
                check: [
                    'Is every pointer checked for `!= nil` before `*ptr`?',
                    'Did a method modifying fields use a pointer receiver `func (t *Task)` instead of a value receiver?',
                ],
                ref: {
                    path: 'models/task.go',
                    anchor: 'type Task struct {',
                    lines: 28,
                    note: 'Nullable columns use pointer types like *int64 and *date.Date.',
                },
            },
            {
                id: 'generics',
                title: 'Generics & Sometimes[T]',
                idea: 'Square brackets `[T]` parameterize functions and wrapper types with real compile-time types.',
                explain: [
                    '`model.Query[models.Task]()` returns a builder whose `.Get(r)` yields `[]models.Task`—zero casting.',
                    '`validation.Sometimes[T]` tracks whether a PATCH JSON key was present (`Set`) alongside its typed `Value`.',
                    '`db.JSON[Preferences]` automatically marshals/unmarshals a Go struct to/from a JSON column.',
                ],
                php: 'Like PHPDoc `@template T` annotations, except enforced by the Go compiler at runtime and compile time.',
                example: `if form.Title.Set {
    task.Title = form.Title.Value
}
if form.DueOn.Set {
    task.DueOn = form.DueOn.Value // may be nil to clear the date
}`,
                check: [
                    'In PATCH handlers, did the code check `.Set` before overwriting the model field?',
                    'Does a nullable `Sometimes[*T]` field handle `Value == nil` cleanly?',
                ],
                ref: {
                    path: 'handlers/tasks/tasks.go',
                    anchor: 'type UpdateTaskForm struct {',
                    lines: 22,
                    note: 'Every PATCHable field wraps its type in validation.Sometimes.',
                },
            },
        ],
    },
    {
        id: 'flow',
        title: 'Errors, context & defer',
        summary: 'Three Go idioms appear in almost every handler, job, and action in Shipyard.',
        concepts: [
            {
                id: 'errors',
                title: 'Explicit error returns & web.Fail',
                idea: 'Every operation that can fail returns an `error` as its last value—handle it immediately.',
                explain: [
                    '`if err != nil { return web.Fail(err) }` turns any framework, policy, validation, or SQL error into the right HTTP response.',
                    '`errors.Is(err, db.ErrNoRows)` checks wrapped error causes safely.',
                    'Returning early keeps the happy path unindented and easy to scan.',
                ],
                php: 'Instead of wrapping blocks in `try / catch`, each fallible call is checked on the next line.',
                example: `project, err := model.FromRoute[models.Project](r, "project")
if err != nil {
    return web.Fail(err)
}
if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
    return web.Fail(err)
}`,
                check: [
                    'Is any error discarded with `_` on a database write, storage call, or auth check?',
                    'Does a background job return `err` so the queue worker knows to retry it?',
                ],
                ref: {
                    path: 'handlers/projects/projects.go',
                    anchor: 'func Edit(r *web.Request) *web.Response {',
                    note: 'Early-return error handling keeps handlers flat and readable.',
                },
            },
            {
                id: 'context',
                title: 'context.Context everywhere',
                idea: '`ctx` carries cancellation, deadlines, database transactions, and the current actor down the call stack.',
                explain: [
                    '`*web.Request` implements `context.Context`, so you can pass `r` directly to `model.Query`, `cache`, or `actions`.',
                    'Inside `db.Transaction(r, func(ctx context.Context) error { ... })`, always pass the inner `ctx`—not the outer `r`—so queries share the transaction!',
                    '`support.WithActor(ctx, user.ID)` attaches who triggered a change without global state.',
                ],
                php: 'Replaces Laravel PHP’s static facades and global request container with an explicit first argument.',
                example: `err := db.Transaction(r, func(ctx context.Context) error {
    if err := model.Create(ctx, project); err != nil {
        return err
    }
    return attachOwner(ctx, project.ID, owner.ID)
})`,
                check: [
                    'Inside `db.Transaction(r, func(ctx context.Context) error)`, did every query use `ctx` instead of `r`?',
                    'In a background workflow or job, did mutations propagate `support.WithActor(ctx, userID)`?',
                ],
                ref: {
                    path: 'actions/projects.go',
                    anchor: 'func CreateProject(ctx context.Context, owner *models.User, project *models.Project) error {',
                    note: 'Uses the transaction ctx for both writes.',
                },
            },
            {
                id: 'defer',
                title: 'defer for guaranteed cleanup',
                idea: '`defer fn()` schedules a call to run when the surrounding function returns, no matter how it exits.',
                explain: [
                    'Open a file, lock, or tracing span—then `defer` its close/end on the very next line.',
                    'Runs even if the function returns early on an error.',
                ],
                php: 'Like `try { ... } finally { ... }` without adding an extra indentation level.',
                example: `ctx, span := tracing.Start(ctx, "reports.workload")
defer span.End()`,
                check: [
                    'Is `defer f.Close()` called *after* checking `if err != nil` from opening `f`?',
                    'Is `defer` accidentally inside a `for` loop (where it won’t run until the whole function ends)?',
                ],
                ref: {
                    path: 'reports/reports.go',
                    anchor: 'func Workload(ctx context.Context, user *models.User) ([]WorkloadPoint, error) {',
                    lines: 12,
                    note: 'Ends the tracing span automatically on every return path.',
                },
            },
        ],
    },
    {
        id: 'interfaces',
        title: 'Interfaces & packages',
        summary: 'How Shipyard keeps services testable and handlers decoupled without DI containers or YAML.',
        concepts: [
            {
                id: 'interfaces',
                title: 'Implicit interfaces',
                idea: 'A type satisfies an interface automatically simply by having the required methods—no `implements` keyword.',
                explain: [
                    '`SignatureScanner` satisfies `services.FileScanner` because it defines `Scan(ctx, name, data) error`.',
                    '`*support.ProjectArchivedError` satisfies `web.Responder` because it defines `Respond(*web.Request) *web.Response`.',
                    'In tests, swapping a fake scanner is just passing any struct with a `Scan` method.',
                ],
                php: 'Like PHP interfaces, except duck-typed and verified by the compiler at compile time.',
                example: `type FileScanner interface {
    Scan(ctx context.Context, filename string, data []byte) error
}

type SignatureScanner struct{}

func (SignatureScanner) Scan(_ context.Context, _ string, data []byte) error { ... }`,
                check: [
                    'Are interfaces small (1–3 methods) and defined near where they are used?',
                    'Does a custom error implement both `Error() string` and `StatusCode() int`?',
                ],
                ref: {
                    path: 'services/services.go',
                    anchor: 'type FileScanner interface {',
                    lines: 22,
                    note: 'Swappable virus scanner interface satisfied implicitly.',
                },
            },
            {
                id: 'closures',
                title: 'First-class functions & closures',
                idea: 'Functions are ordinary values—used for policies, Inertia deferred props, and query scopes.',
                explain: [
                    '`inertia.Defer(func(ctx context.Context) (T, error) { ... }, "stats")` only runs when Inertia asks for that deferred group.',
                    '`models.ViewProject(r, &project)` returns a closure (`auth.Ability[User]`) capturing the project.',
                ],
                php: 'Just like PHP `fn () => ...` arrow functions and closures, with full static types.',
                example: `"stats": inertia.Defer(func(ctx context.Context) (events.ProjectStats, error) {
    return actions.GetProjectStats(ctx, projectID)
}, "stats")`,
                check: [
                    'Does a deferred/lazy closure use the `ctx` argument passed into it rather than a stale request?',
                    'Does a closure accidentally capture a mutated loop variable?',
                ],
                ref: {
                    path: 'handlers/projects/projects.go',
                    anchor: '"stats": inertia.Defer(',
                    lines: 12,
                    note: 'Deferred prop closure executed in its own Inertia group.',
                },
            },
        ],
    },
];

export const concepts: Concept[] = chapters.flatMap((c) => c.concepts);

export const walkthrough = {
    title: 'Read a real handler line by line',
    path: 'handlers/projecttasks/projecttasks.go',
    lines: [
        {
            code: 'func Store(r *web.Request) *web.Response {',
            note: 'Every handler takes `*web.Request` (which also implements `context.Context`) and returns `*web.Response`.',
        },
        {
            code: 'project, err := model.FromRoute[models.Project](r, "project")\nif err != nil { return web.Fail(err) }',
            note: 'Generic route-model binding resolves `{project}` by `slug` (`RouteKeyName()`), returning 404 automatically if missing.',
        },
        {
            code: 'if err := auth.Authorize(r, models.UpdateProject(r, &project)); err != nil {\n    return web.Fail(err)\n}',
            note: 'Calls a typed `auth.Ability[models.User]` function—no string ability names. Non-members receive 404 via `DenyAsNotFound()`.',
        },
        {
            code: 'if project.IsArchived() {\n    return web.Fail(support.NewProjectArchivedError("Archived projects cannot accept new tasks."))\n}',
            note: 'Domain rule returning a custom `web.Responder` that renders HTTP 423 Locked with its own Inertia error page.',
        },
        {
            code: 'form, err := r.ValidateIn[StoreTaskForm]("task")\nif err != nil { return web.Fail(err) }',
            note: 'Validates JSON against `StoreTaskForm.Rules()` (including `rule.TodayOrAfter` and `model.Exists[models.User]()`) inside the `"task"` error bag.',
        },
        {
            code: 'task := models.Task{ ProjectID: project.ID, Title: form.Title, DueOn: form.DueOn, AssigneeID: form.AssigneeID }\nif err := model.Create(r, &task); err != nil { return web.Fail(err) }',
            note: 'Passing `&task` runs `Creating` hooks, inserts into SQLite, sets `task.ID`, and fires `model.Created[models.Task]` listeners.',
        },
        {
            code: 'return web.RedirectBack(r).With("toast", "Task created.")',
            note: '303 redirect back with a one-time flash toast; Inertia refreshes the project page and triggers Sonner.',
        },
    ],
};

export const exercises: Exercise[] = [
    {
        title: 'The transaction that wasn’t',
        code: `err := db.Transaction(r, func(ctx context.Context) error {
    if err := model.Create(r, &project); err != nil {
        return err
    }
    return attachOwner(ctx, project.ID, user.ID)
})`,
        question: 'This compiles and passes happy-path tests. What subtle bug is hiding inside the transaction?',
        answer: '`model.Create(r, &project)` passes the outer `*web.Request` (`r`) instead of the transaction’s `ctx`! If `attachOwner` fails, the project insert will NOT roll back because it ran outside the transaction.',
    },
    {
        title: 'Silent PATCH wipe',
        code: `type UpdateTaskForm struct {
    Title string \`json:"title"\`
    Body  string \`json:"body"\`
}

func Update(r *web.Request) *web.Response {
    form, _ := r.Validate[UpdateTaskForm]()
    task.Body = form.Body
    ...
}`,
        question:
            'A user drags a task card on the Kanban board sending `{ "status": "done" }`. What two things go wrong here?',
        answer: '1) Ignoring `err` with `_` lets invalid requests proceed with empty zero-value fields. 2) Because `Body` is a plain `string` instead of `validation.Sometimes[*string]`, omitting `"body"` from the JSON sets `form.Body` to `""` and wipes the task’s description!',
    },
    {
        title: 'The nil pointer panic',
        code: `func notifyAssignee(ctx context.Context, task models.Task) error {
    if *task.AssigneeID == 0 {
        return nil
    }
    return sendNotice(ctx, *task.AssigneeID)
}`,
        question: 'This works for assigned tasks. What happens when an unassigned task is saved?',
        answer: 'Runtime panic (`invalid memory address or nil pointer dereference`)! For an unassigned task, `task.AssigneeID` is `nil`. Check `if task.AssigneeID == nil` before dereferencing `*task.AssigneeID`.',
    },
    {
        title: 'Leaked webhook secret',
        code: `type Project struct {
    ID            int64                  \`json:"id"\`
    Name          string                 \`json:"name"\`
    WebhookSecret crypt.Encrypted[string] \`json:"webhook_secret"\`
}`,
        question: 'The secret is encrypted at rest in SQLite. Why is this still a security bug?',
        answer: 'Because `Project` is passed as an Inertia prop, `encoding/json` serializes every exported field unless tagged `json:"-"`. Tagging it `json:"webhook_secret"` leaks the decrypted secret into every browser’s page props!',
    },
];

export const compilerMessages: { message: string; meaning: string; fix: string }[] = [
    {
        message: 'imported and not used: "..."',
        meaning: 'Go treats unused imports as compile errors to keep builds fast and files clean.',
        fix: 'Remove the import (or use `goimports` / editor save hook).',
    },
    {
        message: 'declared and not used: x',
        meaning: 'A local variable was assigned with `:=` and never read.',
        fix: 'Use the variable, remove it, or assign intentionally ignored values to `_`.',
    },
    {
        message: 'cannot use x (variable of type T) as *T value',
        meaning: 'A function expects a pointer (`*models.Task`) so it can mutate or accept `nil`, but got a value.',
        fix: 'Pass `&x` if you have a variable, or dereference `*ptr` after a `nil` check in the reverse case.',
    },
    {
        message: 'no new variables on left side of :=',
        meaning: 'Every variable on the left of `:=` is already declared in the current block.',
        fix: 'Use `=` instead of `:=` to reassign existing variables (like `err`).',
    },
    {
        message: 'impossible type switch case: T (does not implement I)',
        meaning: 'A method on `T` has a pointer receiver (`func (*T) ...`), so only `*T` satisfies the interface.',
        fix: 'Match `case *T:` instead of `case T:` in the type switch.',
    },
    {
        message: 'cannot use ... as auth.Ability[models.User]',
        meaning: 'The policy function signature doesn’t match `func(*models.User) error`.',
        fix: 'Wrap the check in a constructor returning `auth.Ability[models.User]`, e.g. `models.UpdateTask(r, &task)`.',
    },
];
