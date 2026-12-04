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
    intro: 'Learn how Go thinks, read it in this app, then write it yourself. Each lesson has a prediction, an exercise and a question to answer in your own words.',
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
        title: 'Zero values & explicit pointers',
        text: 'Every type has a known zero value (`0`, `""`, `false`, `nil`). Many are ready to use, but writing to a nil map panics. A pointer (`*string`, `*int64`, `*time.Time`) explicitly represents “optional / nullable” or “mutate this in place”.',
    },
    {
        title: 'No hidden magic at runtime',
        text: 'No lazy-loading proxies, no magic `__get` attributes, and no string controller names. The compiler checks handler, field and policy types. Route paths, tags and relationship names are still text.',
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
        title: 'Leaked API token',
        code: `type User struct {
    ID       int64   \`json:"id"\`
    Name     string  \`json:"name"\`
    APIToken *string \`json:"api_token"\`
}`,
        question: 'This compiles, and no page shows the token. Why is it still a security bug?',
        answer: 'An Inertia prop is JSON the browser can read. `encoding/json` includes every exported field unless it is tagged `json:"-"`, so the stored token hash reaches everyone who receives this user. (`crypt.Encrypted` protects itself by refusing to encode, but a plain string doesn’t.)',
    },
];

// Real Go 1.27 output, captured by compiling or running each case. Positions are trimmed.
export const compilerMessages: { message: string; meaning: string; fix: string }[] = [
    {
        message: '"strings" imported and not used',
        meaning: 'An unused import is a compile error, not a warning. It keeps dependencies honest and builds fast.',
        fix: 'Remove the import. Editors run `goimports` on save to add and remove imports for you.',
    },
    {
        message: 'declared and not used: x',
        meaning:
            'A local variable was created and never read. Package-level variables are allowed to be unused; locals are not.',
        fix: 'Use it, delete it, or assign the value to `_` if you really mean to drop it.',
    },
    {
        message: 'no new variables on left side of :=',
        meaning: '`:=` must create at least one new variable in the current block. Here every name already exists.',
        fix: 'Use `=` to assign to the existing variables (usually `err`).',
    },
    {
        message: 'assignment mismatch: 1 variable but f returns 2 values',
        meaning: 'The function returns two results, typically `(value, error)`, and you kept only one.',
        fix: 'Receive both: `n, err := f()`. Drop one explicitly with `_` only when that is safe.',
    },
    {
        message: 'cannot use t (variable of struct type Task) as *Task value in argument to save',
        meaning: 'The function wants a pointer, so it can change the original or accept `nil`. You passed a copy.',
        fix: 'Pass `&t`. In the reverse case, dereference with `*p` after checking `p != nil`.',
    },
    {
        message: 'cannot use s (variable of type string) as TaskStatus value in argument to set',
        meaning:
            '`TaskStatus` is its own type, even though it is built on `string`. Go never converts between named types silently.',
        fix: 'Convert explicitly, `TaskStatus(s)`, after you have validated `s`.',
    },
    {
        message:
            'cannot use Sig{} (value of struct type Sig) as Scanner value in variable declaration: Sig does not implement Scanner (method Scan has pointer receiver)',
        meaning:
            '`Scan` is declared on `*Sig`, so only a pointer has that method. A plain `Sig` value does not fit the interface.',
        fix: 'Use `&Sig{}`, or give the method a value receiver if it never changes the struct.',
    },
    {
        message: 'impossible type switch case: Sig',
        meaning:
            'The next line says why: “s (variable of interface type Scanner) cannot have dynamic type Sig (method Scan has pointer receiver)”. A `Scanner` can never hold a plain `Sig`, so this case could never match.',
        fix: 'Match `case *Sig:` instead.',
    },
    {
        message:
            'cannot use isAdmin (value of type func(u *User) bool) as Ability[User] value in argument to Authorize',
        meaning:
            'An ability must be exactly `func(*User) error`. A function returning `bool` has a different type, even if it means the same thing.',
        fix: 'Return an error: `nil` to allow, `auth.Deny(...)` or `auth.DenyAsNotFound()` to refuse. Policies here are constructors such as `models.UpdateProject(r, &project)`.',
    },
    {
        message: 'missing return',
        meaning: 'Some path through the function reaches the closing brace without returning a value.',
        fix: 'Add the final `return`, often in an `else` or after the `switch`.',
    },
    {
        message: 'undefined: strings.builder (but have Builder)',
        meaning: 'Lowercase names are private to their package, so `builder` is invisible outside `strings`.',
        fix: 'Use the exported name, `strings.Builder`.',
    },
    {
        message: 'panic: assignment to entry in nil map',
        meaning:
            'At run time: a map variable was declared but never created, and you wrote to it. Reading a nil map is fine; writing panics.',
        fix: 'Create it first: `m := make(map[string]int)` or a literal `map[string]int{}`.',
    },
    {
        message: 'panic: runtime error: invalid memory address or nil pointer dereference',
        meaning:
            'At run time: `*p` or `p.Field` was used while `p` was `nil`, for example an unassigned task’s `*task.AssigneeID`.',
        fix: 'Check `if p != nil` before reading through it, or return early when it is missing.',
    },
    {
        message: 'panic: runtime error: index out of range [3] with length 3',
        meaning: 'At run time: valid indexes are `0` to `len-1`. Go checks every index; it never reads past the end.',
        fix: 'Check `i < len(s)` first, or loop with `range`.',
    },
    {
        message: 'panic: interface conversion: interface {} is string, not int',
        meaning: 'At run time: a type assertion `v.(int)` guessed the wrong type and had no `ok` to fall back on.',
        fix: 'Use the two-result form `n, ok := v.(int)` or a type switch.',
    },
    {
        message: 'panic: send on closed channel',
        meaning:
            'At run time: something sent after the channel was closed. Usually a receiver closed it, or two senders each tried to close.',
        fix: 'Only the single sender closes, after its last send. With several senders, close after a `WaitGroup` says they are all done.',
    },
    {
        message: 'fatal error: all goroutines are asleep - deadlock!',
        meaning:
            'At run time: every goroutine is blocked, for example an unbuffered send with nobody receiving. The runtime can only spot this when nothing at all can run.',
        fix: 'Make sure each send has a receiver (or a buffer), and each wait can end: a close, a `ctx.Done()` case, or a timeout.',
    },
];
