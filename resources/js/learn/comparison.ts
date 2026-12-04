export type Verdict = 'same' | 'different' | 'missing' | 'extra' | 'neither';

export interface ComparisonRow {
    area: string;
    feature: string;
    verdict: Verdict;
    php: string;
    go: string;
    phpDoc?: string;
    goDoc?: string;
}

export interface CodePair {
    title: string;
    note: string;
    php: string;
    go: string;
}

export const verdicts: Record<Verdict, { label: string; help: string }> = {
    same: { label: 'Same idea', help: 'Both have it and it works much the same way.' },
    different: { label: 'Different', help: 'Both can do it, with idiomatic Go vs PHP syntax.' },
    missing: { label: 'Missing in Go', help: 'PHP has it. Not built into go.laravel.com v0.1.0 yet.' },
    extra: { label: 'Extra in Go', help: 'Built into Laravel for Go without needing extra packages.' },
    neither: { label: 'In neither', help: 'Neither framework ships a fluent builder for it.' },
};

export const codePairs: CodePair[] = [
    {
        title: 'Routing & middleware groups',
        note: 'No string controller resolution or reflection — handlers are plain package functions checked at compile time.',
        php: `Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/projects/{project}', [ProjectController::class, 'show'])
        ->name('projects.show');

    Route::post('/projects/{project}/archive', [ProjectArchiveController::class, 'store'])
        ->name('projects.archive');
});`,
        go: `route.Middleware(
    auth.Authenticate{},
    auth.RequireVerifiedEmail{},
    web.MiddlewareFunc(appmw.RememberActor),
).Group(func(route *routing.Router) {
    route.Get("/projects/{project}", projects.Show).Name("projects.show")
    route.Post("/projects/{project}/archive", projectarchives.Store).Name("projects.archive")
})`,
    },
    {
        title: 'Validation & partial PATCH updates',
        note: 'Pointer-to-field rules catch typos at compile time, and `validation.Sometimes[T]` cleanly separates omitted fields from nulls.',
        php: `class UpdateTaskRequest extends FormRequest
{
    public function rules(): array
    {
        return [
            'title'    => ['sometimes', 'required', 'string', 'max:160'],
            'priority' => ['sometimes', Rule::in(['low', 'medium', 'high', 'urgent'])],
            'due_on'   => ['sometimes', 'nullable', 'date'],
        ];
    }
}`,
        go: `type UpdateTaskForm struct {
    Title    validation.Sometimes[string]     \`json:"title"\`
    Priority validation.Sometimes[string]     \`json:"priority"\`
    DueOn    validation.Sometimes[*date.Date] \`json:"due_on"\`
}

func (f *UpdateTaskForm) Rules() validation.Rules {
    return validation.For(f,
        rule.Field(&f.Title, rule.Required, rule.Max(160)),
        rule.Field(&f.Priority, rule.In("low", "medium", "high", "urgent")),
    )
}`,
    },
    {
        title: 'Models, eager loading & counts',
        note: 'Plain structs with zero base class and zero accidental lazy-loading N+1 queries.',
        php: `class Project extends Model
{
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)->withPivot('role')->withTimestamps();
    }
}

$projects = Project::with('owner')
    ->withCount('openTasks')
    ->latest()
    ->get();`,
        go: `type Project struct {
    ID      int64           \`json:"id"\`
    OwnerID int64           \`json:"owner_id"\`
    // … more columns
    Owner   *User           \`json:"owner,omitzero" model:"belongs_to,foreign_key=owner_id"\`
    Members []ProjectMember \`json:"members,omitzero" model:"belongs_to_many,table=project_user,…"\`
}

projects, err := model.Query[models.Project]().
    With("owner").
    WithCount("open_tasks").
    OrderByDesc("id").
    Get(r)`,
    },
    {
        title: 'Authorization policies',
        note: 'Abilities are typed functions returning `auth.Ability[User]` — no magic ability strings.',
        php: `class ProjectPolicy
{
    public function view(User $user, Project $project): Response
    {
        return $project->hasMember($user)
            ? Response::allow()
            : Response::denyAsNotFound();
    }
}

Gate::authorize('view', $project);`,
        go: `func ViewProject(ctx context.Context, project *Project) auth.Ability[User] {
    return func(user *User) error {
        if user.IsAdmin {
            return nil
        }
        ok, err := project.HasMember(ctx, user.ID)
        if err != nil {
            return err
        }
        if !ok {
            return auth.DenyAsNotFound()
        }
        return nil
    }
}

if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
    return web.Fail(err)
}`,
    },
    {
        title: 'Inertia live props & BroadcastProps',
        note: 'Real-time updates are built directly into Inertia props with `.LiveOn()` and `.Throttle()`.',
        php: `return Inertia::render('Projects/Show', [
    'stats' => Inertia::defer(fn () => ProjectStats::for($project), 'stats'),
    'tasks' => fn () => $project->tasks()->latest()->get(),
]);`,
        go: `return inertia.Render("Projects/Show", inertia.Props{
    "stats": inertia.Defer(func(ctx context.Context) (events.ProjectStats, error) {
        return actions.GetProjectStats(ctx, projectID)
    }, "stats").LiveOn(projectChannel, events.ProjectStatsRefreshed{}),
    "tasks": inertia.Lazy(loadTasks).
        LiveOn(projectChannel, events.TaskChanged{}).
        Throttle(time.Second),
})`,
    },
    {
        title: 'Durable multi-step workflows',
        note: '`go.laravel.com/workflow` runs parallel steps, sleeps for days without holding a goroutine, and resumes via signed email URLs.',
        php: `// In PHP, multi-day human approvals usually combine delayed jobs,
// state columns, signed routes, and manual timeout checks.`,
        go: `// workflows/onboard_user.go, with the step bodies shortened
func (w OnboardUser) Handle(run *workflow.Run) error {
    if err := run.Do("send welcome email", func(ctx context.Context) error {
        /* … mail.To(user).Send(ctx, mails.Welcome{…}) */
    }); err != nil {
        return err
    }

    if err := run.Sleep(48*time.Hour, workflow.Named("let them explore")); err != nil {
        return err
    }

    created, err := run.Step("count created tasks", func(ctx context.Context) (int, error) {
        return model.Query[models.Task]().WhereEq("creator_id", w.UserID).Count(ctx)
    })
    if err != nil {
        return err
    }
    if created == 0 {
        return run.Do("send tips", func(ctx context.Context) error { /* … */ })
    }
    return nil
}`,
    },
];

const row = (
    area: string,
    feature: string,
    verdict: Verdict,
    php: string,
    go: string,
    phpDoc?: string,
    goDoc?: string,
): ComparisonRow => ({ area, feature, verdict, php, go, phpDoc, goDoc });

export const comparison: ComparisonRow[] = [
    // Routing & HTTP
    row(
        'Routing & HTTP',
        'Route groups & middleware',
        'same',
        '`Route::middleware([...])->group(...)`',
        '`route.Middleware(...).Group(func(route *routing.Router) { ... })`',
        'routing',
        'routing',
    ),
    row(
        'Routing & HTTP',
        'Route model binding',
        'same',
        'Type-hinted controller parameter (`Project $project`) with `getRouteKeyName()`',
        '`model.FromRoute[models.Project](r, "project")` honoring `RouteKeyName()`',
        'routing#route-model-binding',
        'models',
    ),
    row(
        'Routing & HTTP',
        'Direct Inertia & redirect routes',
        'same',
        '`Route::inertia(...)`, `Route::permanentRedirect(...)`',
        '`route.Inertia(...)`, `route.PermanentRedirect(...)`',
        'routing#redirect-routes',
        'routing',
    ),
    row(
        'Routing & HTTP',
        'Rate limiting',
        'same',
        '`throttle:60,1` middleware and `RateLimiter::attempt`',
        '`middleware.ThrottlePerMinute(60)` and `rate.Check/Hit/Clear`',
        'rate-limiting',
        'rate-limiting',
    ),
    row(
        'Routing & HTTP',
        'SSE & streamed JSON',
        'same',
        '`response()->eventStream(...)` and `response()->streamJson(...)`',
        '`web.StreamEvents(...)` and `web.JSONStream[T](...)`',
        'responses#streamed-responses',
        'responses',
    ),
    row(
        'Routing & HTTP',
        'Server-driven <head> metadata',
        'extra',
        'Managed in Blade or React `<Head>` components',
        'Built-in `head.Config`, `head.Merge`, and `head.ErrorPage` synced across SSR and Inertia',
        undefined,
        'inertia',
    ),

    // Validation & Input
    row(
        'Validation & Input',
        'Request validation',
        'different',
        '`FormRequest` classes with string rule arrays',
        'Typed Go structs with `validation.For(f, rule.Field(&f.Name, ...))`',
        'validation',
        'validation',
    ),
    row(
        'Validation & Input',
        'Partial PATCH semantics',
        'different',
        '`sometimes` rule paired with `$request->validated()`',
        '`validation.Sometimes[T]` distinguishes omitted, null, and set values',
        'validation#validating-when-present',
        'validation',
    ),
    row(
        'Validation & Input',
        'Named error bags',
        'same',
        '`$request->validateWithBag("invite", ...)`',
        '`r.ValidateIn[Form]("invite")`',
        'validation#named-error-bags',
        'validation',
    ),
    row(
        'Validation & Input',
        'Query string decoding',
        'different',
        '`$request->query("status")` or `$request->enum(...)`',
        '`r.Query[IndexFilters]()` decodes query params into a typed struct',
        'requests#retrieving-input-from-the-query-string',
        'validation',
    ),
    row(
        'Validation & Input',
        'Precognition live validation',
        'missing',
        'Built-in `HandlePrecognitiveRequests` middleware',
        'Not in `go.laravel.com@v0.1.0` yet',
        'precognition',
        undefined,
    ),

    // Models & Database
    row(
        'Models & Database',
        'Models & relationships',
        'different',
        'ActiveRecord classes extending `Model` with dynamic magic properties',
        'Plain Go structs with `model:"belongs_to"` / `belongs_to_many` / `morph_to` tags; no lazy-loading N+1s',
        'eloquent-relationships',
        'models',
    ),
    row(
        'Models & Database',
        'Eager loading & counts',
        'same',
        '`Project::with("owner")->withCount("tasks")->get()`',
        '`model.Query[Project]().With("owner").WithCount("tasks").Get(r)`',
        'eloquent-relationships#eager-loading',
        'models',
    ),
    row(
        'Models & Database',
        'Encrypted & JSON columns',
        'same',
        '`encrypted` and `array` / `AsArrayObject` casts',
        'Generic column types `crypt.Encrypted[string]` and `db.JSON[Preferences]`',
        'eloquent-mutators#encrypted-casting',
        'models',
    ),
    row(
        'Models & Database',
        'FirstOrCreate, Replicate & Row locks',
        'same',
        '`firstOrCreate`, `replicate()`, `lockForUpdate()`, `increment()`',
        '`model.FirstOrCreate`, `model.Replicate`, `.LockForUpdate()`, `.Increment()`',
        'eloquent',
        'models',
    ),
    row(
        'Models & Database',
        'CTEs & Window functions',
        'neither',
        'No fluent CTE/window builder; use raw SQL or a community package',
        'No fluent CTE/window builder; parameterized `db.Select[T]` with `db.In(...)` maps rows to structs',
        'queries#raw-expressions',
        'database',
    ),
    row(
        'Models & Database',
        'Offset & cursor pagination',
        'same',
        '`paginate(15)->withQueryString()->onEachSide(1)` & `cursorPaginate()`',
        '`Paginate(r, 15)` + `.WithQueryString().OnEachSide(1)` & `CursorPaginate`',
        'pagination',
        'pagination',
    ),
    row(
        'Models & Database',
        'Migrations & seeders',
        'different',
        'Timestamped PHP migration classes (`up` / `down`)',
        'Forward-only Go migration functions (`schema.Create`) registered in `database/migrations/`',
        'migrations',
        'migrations',
    ),

    // Auth & Policies
    row(
        'Auth & Policies',
        'Session auth, resets & verification',
        'same',
        'Session guard, `MustVerifyEmail`, and password broker',
        '`auth.Session`, `auth.RequireVerifiedEmail`, `auth.SendResetLink`, `auth.ResetPassword`',
        'authentication',
        'authentication',
    ),
    row(
        'Auth & Policies',
        'Authorization policies',
        'different',
        'Policy classes registered per model, called with `Gate::authorize("update", $task)`',
        'Typed `auth.Ability[User]` functions called with `auth.Authorize(r, models.UpdateTask(r, &task))`',
        'authorization#creating-policies',
        'authorization',
    ),
    row(
        'Auth & Policies',
        'API tokens (Sanctum)',
        'missing',
        'First-party Laravel Sanctum package',
        'No Sanctum package bundled; built cleanly with custom `auth.Via` guard + SHA-256 hashes',
        'sanctum',
        'authentication',
    ),

    // Real-time & Inertia
    row(
        'Real-Time & Inertia',
        'Deferred, Optional, Once, Merge & Scroll props',
        'same',
        '`Inertia::defer`, `optional`, `once`, `merge`, `scroll`',
        '`inertia.Defer`, `Optional`, `Once`, `Merge`, `Scroll`',
        'inertia',
        'inertia',
    ),
    row(
        'Real-Time & Inertia',
        'Live Inertia props (.LiveOn / BroadcastProps)',
        'extra',
        'Requires manual Echo listeners + `router.reload({ only })`',
        'Built straight into props: `.LiveOn(channel, Event{}).Throttle(...)` and push-payload `BroadcastProps()`',
        undefined,
        'inertia',
    ),
    row(
        'Real-Time & Inertia',
        'Broadcasting & presence channels',
        'same',
        '`routes/channels.php` + Reverb + Laravel Echo',
        '`routes/channels.go` (`channel.Private` / `channel.Presence`) + Reverb + Laravel Echo',
        'broadcasting',
        'broadcasting',
    ),

    // Queues, Workflows & Ops
    row(
        'Queues & Workflows',
        'Jobs, chains, batches & job middleware',
        'same',
        '`Bus::chain`, `Bus::batch`, `WithoutOverlapping`, `RateLimited`',
        '`queue.NewChain`, `queue.NewBatch`, `DebounceFor`, and `queue.Middleware`',
        'queues',
        'queues',
    ),
    row(
        'Queues & Workflows',
        'Durable multi-step workflows',
        'extra',
        'Requires a third-party package (e.g. `laravel-workflow`) or Temporal',
        'First-party `go.laravel.com/workflow` with `run.Go`, `run.Sleep`, `run.Inbox`, and signed `ResumeURL`',
        undefined,
        'workflows',
    ),
    row(
        'Queues & Workflows',
        'Task scheduling',
        'same',
        '`Schedule::job(...)->dailyAt("02:00")->withoutOverlapping()`',
        '`s.Job(jobs.SnapshotProjects{}).Name("project-snapshots").DailyAt("23:55").OnOneRunner()`; commands add `.WithoutOverlapping()`',
        'scheduling',
        'scheduling',
    ),
    row(
        'Queues & Workflows',
        'Feature flags (Pennant)',
        'same',
        'First-party Laravel Pennant (`Feature::define`, `Feature::for($user)`)',
        'Built-in `go.laravel.com/feature` (`feature.Define`, `feature.For(user).All`)',
        'pennant',
        'feature-flags',
    ),
    row(
        'Queues & Workflows',
        'Full-text search (Scout)',
        'same',
        'First-party Laravel Scout (`Task::search($q)`)',
        'Built-in `go.laravel.com/search` (`search.Query[Task](q).WhereIn(...).Paginate(...)`)',
        'scout',
        'search',
    ),
    row(
        'Queues & Workflows',
        'OpenTelemetry tracing',
        'extra',
        'Requires OpenTelemetry PHP extension & community SDK wiring',
        'Built-in `go.laravel.com/tracing` spans (`tracing.Start`)',
        undefined,
        'tracing',
    ),
    row(
        'Queues & Workflows',
        'HTTP feature testing & fakes',
        'same',
        '`$this->actingAs($user)->post(...)->assertInertia(...)` + `Queue::fake()`',
        '`tests.New(t)` returns a `*laraveltest.Client` (`client.ActingAs(&user)`, `AssertInertia`, `AssertInvalidIn`) + fakes such as `mailtest`, `notificationtest`, `workflowtest`',
        'http-tests',
        'testing',
    ),
];
