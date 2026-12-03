export interface CompareSection {
    id: string;
    title: string;
    subtitle: string;
    takeaway: string;
    php: string;
    go: string;
}

export const COMPARE_SECTIONS: CompareSection[] = [
    {
        id: 'routing',
        title: 'Routing & Route Model Binding',
        subtitle: 'Declarative route groups with explicit handler references',
        takeaway:
            'In Go there is no string-based controller resolution or reflection magic — handlers are plain functions referenced directly by package, so typos fail at compile time.',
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
        id: 'validation',
        title: 'Request Validation & Partial Updates',
        subtitle: 'FormRequest arrays vs compile-time typed structs',
        takeaway:
            'Go validates into a dedicated struct with validation.For(f, rule.Field(&f.Title, ...)). Pointer-to-field references catch misspelled keys at compile time, and validation.Sometimes[T] cleanly models PATCH semantics.',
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
        id: 'models',
        title: 'Models, Relationships & Queries',
        subtitle: 'ActiveRecord magic vs plain Go structs with explicit context',
        takeaway:
            'Models in Laravel for Go are plain structs with no base class and no lazy-loading N+1 traps. Relationships are declared via struct tags and always eager-loaded with .With(...) or queried with model.Related.',
        php: `class Project extends Model
{
    public function members(): BelongsToMany
    {
        return $this->belongsToMany(User::class)
            ->withPivot('role')
            ->withTimestamps();
    }
}

$projects = Project::with('owner')
    ->withCount('openTasks')
    ->latest()
    ->get();`,
        go: `type Project struct {
    ID      int64           \`json:"id"\`
    OwnerID int64           \`json:"owner_id"\`
    Owner   *User           \`json:"owner,omitzero" model:"belongs_to,foreign_key=owner_id"\`
    Members []ProjectMember \`json:"members,omitzero" model:"belongs_to_many,table=project_user"\`
}

projects, err := model.Query[models.Project]().
    With("owner").
    WithCount("open_tasks").
    OrderByDesc("id").
    Get(r)`,
    },
    {
        id: 'policies',
        title: 'Authorization Policies',
        subtitle: 'Class methods vs composable auth.Ability functions',
        takeaway:
            'Every ability is a typed Go function returning auth.Ability[models.User]. Calling auth.Authorize(r, models.UpdateProject(r, &project)) is checked by the compiler — no magic string ability names.',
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
        id: 'inertia-live',
        title: 'Inertia Live Props & BroadcastProps',
        subtitle: 'Real-time updates baked straight into Inertia props',
        takeaway:
            'Laravel for Go integrates Reverb broadcasting directly into Inertia props with .LiveOn(...) and .Throttle(...). Implementing BroadcastProps() on an event pushes fresh values into every browser with zero follow-up HTTP requests.',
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
        id: 'workflows',
        title: 'Durable Multi-Step Workflows',
        subtitle: 'Long-running sleeps, parallel steps & signed approval links',
        takeaway:
            'Built directly into go.laravel.com/workflow: run.Go fans out parallel steps, run.Sleep suspends for days without holding a goroutine, and workflow.ResumeURL creates signed email links that resume a paused run.',
        php: `// In PHP, multi-day approval flows typically combine
// delayed jobs, state columns, signed routes, and manual polling.`,
        go: `func (w OnboardUser) Handle(run *workflow.Run) error {
    if err := run.Do("send welcome email", w.sendWelcome); err != nil {
        return err
    }
    if err := run.Sleep(48*time.Hour, workflow.Named("let them explore")); err != nil {
        return err
    }
    created, err := run.Step("count created tasks", w.countTasks)
    if err == nil && created == 0 {
        return run.Do("send tips", w.sendTips)
    }
    return err
}`,
    },
];
