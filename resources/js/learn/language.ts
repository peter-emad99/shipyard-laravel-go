export interface LanguageTopic {
    id: string;
    title: string;
    tag: string;
    explanation: string;
    code: string;
    tip: string;
}

export const LANGUAGE_TOPICS: LanguageTopic[] = [
    {
        id: 'structs-tags',
        title: 'Structs & Struct Tags Instead of Classes',
        tag: 'Data Modeling',
        explanation:
            'Go has no classes or inheritance. Models, forms, events, and jobs are plain structs. Metadata like JSON field names, database defaults, relationships, and search indexes live in backtick struct tags.',
        code: `type Task struct {
    ID          int64      \`json:"id"\`
    Title       string     \`json:"title" search:"text,weight=3"\`
    AssigneeID  *int64     \`json:"assignee_id" search:"filterable"\`
    CompletedAt *time.Time \`json:"completed_at"\`

    Assignee *User \`json:"assignee,omitzero" model:"belongs_to,foreign_key=assignee_id"\`
}`,
        tip: 'Pointer fields (*string, *int64, *time.Time) represent nullable columns cleanly. Non-pointer fields are guaranteed non-null.',
    },
    {
        id: 'context',
        title: 'Explicit context.Context Everywhere',
        tag: 'Request Scope',
        explanation:
            'Instead of global facades or thread-local containers, Laravel for Go passes the application, active database transaction, clock, and cancellation signal through ctx context.Context. Every *web.Request implements context.Context.',
        code: `func CompleteTask(ctx context.Context, task *models.Task) error {
    now := date.Now(ctx) // respects client.Travel() in tests!
    if err := model.Update(ctx, task, db.Values{
        "status":       models.StatusDone,
        "completed_at": now,
    }); err != nil {
        return err
    }
    return event.Dispatch(ctx, events.TaskCompleted{TaskID: task.ID})
}`,
        tip: 'Inside handlers pass r directly. Inside actions, jobs, and commands take ctx context.Context as the first parameter.',
    },
    {
        id: 'errors',
        title: 'Errors Are Values (No Try/Catch)',
        tag: 'Control Flow',
        explanation:
            'Functions return (value, error) instead of throwing exceptions. Handlers turn any error into the right HTTP response with return web.Fail(err), while lower layers wrap context using fmt.Errorf("...: %w", err).',
        code: `project, err := model.FromRoute[models.Project](r, "project")
if err != nil {
    return web.Fail(err) // *db.NotFoundError -> 404 automatically
}

if project.IsArchived() {
    return web.Fail(support.NewProjectArchivedError("Unarchive first."))
}`,
        tip: 'Custom errors can implement StatusCode() int or web.Responder (Respond(*web.Request) *web.Response) to render dedicated Inertia pages like 423 Locked.',
    },
    {
        id: 'generics',
        title: 'Type-Safe Generics for Queries, Cache & Workflows',
        tag: 'Type Safety',
        explanation:
            'Go generics eliminate unsafe casts when querying models, decoding request bodies, reading cache entries, or declaring typed workflow tokens.',
        code: `form, err := r.Validate[StoreProjectForm]()
task, err := model.Find[models.Task](r, taskID)
stats, ok, err := cache.Get[events.ProjectStats](r, key)
token := workflow.Token[ReviewDecision](fmt.Sprintf("tasks.%d.review", id))`,
        tip: 'Notice how r.Validate[T]() validates body input while r.Query[T]() parses query strings — keeping the two strictly separate.',
    },
    {
        id: 'interfaces',
        title: 'Implicit Interfaces & Swappable Services',
        tag: 'Architecture',
        explanation:
            'In Go, a type satisfies an interface simply by implementing its methods — no "implements" keyword needed. Shipyard uses a 1-method FileScanner interface wired in services/services.go so tests can swap scanners trivially.',
        code: `type FileScanner interface {
    Scan(ctx context.Context, name string, data []byte) error
}

type SignatureScanner struct{}

func (SignatureScanner) Scan(_ context.Context, _ string, data []byte) error {
    if bytes.Contains(data, []byte("EICAR-STANDARD-ANTIVIRUS-TEST-FILE")) {
        return InfectedFileError{}
    }
    return nil
}`,
        tip: 'Keep interfaces small (1-2 methods) and only introduce them when you genuinely need multiple implementations or test doubles.',
    },
    {
        id: 'concurrency',
        title: 'Structured Concurrency with task.Run & r.Background',
        tag: 'Concurrency',
        explanation:
            'Go goroutines are cheap, and go.laravel.com/task adds structured cancellation and panic safety. Use task.Run to parallelize independent queries and r.Background for fire-and-forget cleanup that still waits on graceful shutdown.',
        code: `err := task.Run(ctx,
    func(ctx context.Context) error { /* count open tasks */ },
    func(ctx context.Context) error { /* count overdue tasks */ },
)

// After deleting an attachment row, unlink storage asynchronously:
r.Background(func(ctx context.Context) error {
    return storage.Delete(ctx, filePath)
})`,
        tip: 'Use r.Background for lightweight in-process cleanup; use jobs/ when work needs retries, rate limits, or crash durability.',
    },
    {
        id: 'wiring',
        title: 'Explicit Registration in bootstrap/app.go',
        tag: 'No Magic Discovery',
        explanation:
            'Laravel for Go never scans the filesystem at runtime. Drivers, migrations, morphs, searchable models, features, workflows, listeners, jobs, and commands are all registered explicitly in bootstrap/app.go — which makes binaries small and startup instant.',
        code: `return laravel.Options{
    Drivers:              []db.Driver{sqlite.Driver},
    Migrations:           migrations.All,
    Morphs:               []any{models.Project{}, models.Task{}},
    Features:             features.All,
    Workflows:            workflows.All,
    NotificationChannels: []notification.Channel{notifications.InboxChannel},
    Listeners:            listeners.All,
    Jobs:                 jobs.All,
}`,
        tip: 'If a new listener, job, workflow, or migration never runs, check bootstrap/app.go or the package All slice first!',
    },
];
