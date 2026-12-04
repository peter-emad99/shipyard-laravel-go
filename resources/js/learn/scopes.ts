import {
    Bell,
    Boxes,
    Database,
    FormInput,
    Gauge,
    KeyRound,
    LayoutTemplate,
    type LucideIcon,
    Network,
    Radio,
    Rocket,
    Route,
    ServerCog,
    ShieldCheck,
    TableProperties,
    Workflow,
} from 'lucide-react';

import { type FeatureRow, featureMatrix, topicById } from './registry';

export interface Scope {
    id: string;
    title: string;
    icon: LucideIcon;
    summary: string;
    flow: string[];
    files: string[];
    topics: string[];
    features: string[];
}

export const scopes: Scope[] = [
    {
        id: 'routing',
        title: 'Routing & middleware',
        icon: Route,
        summary:
            'Routes map a URL and HTTP method directly to a typed Go handler function. Middleware wraps groups of routes to enforce auth, rate limits, headers, and actor context.',
        flow: [
            'Browser requests a URL',
            'Router matches the route',
            'Middleware runs outside-in',
            'Handler returns *web.Response',
        ],
        files: ['routes/web.go', 'routes/api.go', 'middleware/middleware.go'],
        topics: [
            'app.bootstrap',
            'public.about',
            'public.head',
            'projects.archive',
            'auth.verify',
            'errors.throttle',
            'errors.archived',
        ],
        features: [
            'Routing, groups & prefixes',
            'route.Inertia & PermanentRedirect',
            'Middleware (built-in & custom)',
            'Rate limiting',
            'Head metadata',
        ],
    },
    {
        id: 'controllers',
        title: 'Handlers (controllers)',
        icon: ServerCog,
        summary:
            'What Laravel PHP calls a controller is a small Go package of resource-oriented handler functions (`Index`, `Show`, `Store`, `Update`, `Destroy`). Non-CRUD actions live in focused sub-resource packages.',
        flow: [
            'Bind model or query from request',
            'Authorize with auth.Ability',
            'Validate input & run action',
            'Return inertia.Render or redirect',
        ],
        files: ['handlers/projects/projects.go', 'handlers/tasks/tasks.go', 'actions/tasks.go'],
        topics: [
            'projects.index',
            'projects.create',
            'projects.archive',
            'projects.edit',
            'projects.export',
            'tasks.index',
            'tasks.edit',
            'tasks.complete',
            'tasks.copy',
            'admin.users',
            'profile.api',
        ],
        features: [
            'Resource handlers & sub-resources',
            'Custom HTTP errors & web.Responder',
            'Server-Sent Events & Streamed JSON',
        ],
    },
    {
        id: 'validation',
        title: 'Validation & input',
        icon: FormInput,
        summary:
            'Every form body is a typed Go struct with `Rules() validation.Rules` using pointer-to-field references (`rule.Field(&f.Title, …)`). Misspelled field names fail at compile time, and `Sometimes[T]` models PATCH cleanly.',
        flow: [
            'Form submits JSON or multipart',
            'r.Validate / r.ValidateIn checks rules',
            'Invalid inputs redirect with error bag',
            'Valid struct fields are strongly typed',
        ],
        files: ['handlers/projecttasks/projecttasks.go', 'handlers/tasks/tasks.go', 'rules/attachment_file.go'],
        topics: [
            'projects.create',
            'projects.edit',
            'projects.new-task',
            'projects.members',
            'tasks.edit',
            'tasks.checklist',
            'tasks.attachments',
            'tasks.review',
            'profile.update',
            'auth.register',
        ],
        features: [
            'Typed request validation & transforms',
            'Query structs (r.Query[T])',
            'Sometimes[T] partial PATCH updates',
            'Error bags (r.ValidateIn)',
            'Nested slices & custom rules',
        ],
    },
    {
        id: 'auth',
        title: 'Auth & permissions',
        icon: KeyRound,
        summary:
            'Session auth powers the web app while a custom `auth.Via` request guard authenticates SHA-256 Bearer tokens for `/api/*`. Policies are plain `auth.Ability[models.User]` functions returning 404 to hide tenant existence.',
        flow: [
            'Guard resolves current user',
            'RequireVerifiedEmail checks status',
            'auth.Authorize runs policy ability',
            'Page receives computed `can` flags',
        ],
        files: ['models/project.go', 'models/task.go', 'support/apitoken.go', 'handlers/sessions/sessions.go'],
        topics: [
            'auth.login',
            'auth.register',
            'auth.password',
            'auth.verify',
            'projects.policy',
            'profile.security',
            'profile.api',
        ],
        features: [
            'Session guard, resets & email verification',
            'Custom Bearer API guard',
            'Typed Policies (auth.Ability)',
        ],
    },
    {
        id: 'queries',
        title: 'Database queries',
        icon: Database,
        summary:
            'From scoped model queries and eager counts to parameterized CTEs, recursive calendars, window functions, and unions. Every report query here includes a step-by-step SQL lesson.',
        flow: [
            'Start with model.Query or db.Select[T]',
            'Scope to accessible project IDs',
            'Join, group, rank, or union',
            'Scan rows directly into Go structs',
        ],
        files: ['reports/reports.go', 'handlers/dashboard/dashboard.go', 'handlers/tasks/tasks.go'],
        topics: [
            'dashboard.stats',
            'dashboard.insights',
            'dashboard.activity',
            'projects.index',
            'tasks.index',
            'reports.throughput',
            'reports.trend',
            'reports.cte',
            'reports.leaderboard',
            'reports.attention',
            'reports.activity',
        ],
        features: ['CTEs, Window functions, Unions & Upserts', 'Pagination (offset & cursor)'],
    },
    {
        id: 'models',
        title: 'Models & migrations',
        icon: TableProperties,
        summary:
            'Models are plain Go structs with no base class and no hidden lazy-loading queries. Relationships live in struct tags, policies sit alongside the model, and migrations are forward-only Go functions.',
        flow: [
            'Migration defines table & indexes',
            'Struct declares columns & relations',
            'Hooks & policies live beside the struct',
            'Factories & seeders populate data',
        ],
        files: ['models/project.go', 'models/task.go', 'models/activity.go', 'database/migrations'],
        topics: [
            'data.schema',
            'projects.create',
            'projects.members',
            'projects.edit',
            'projects.policy',
            'dashboard.activity',
            'layout.learning',
            'tasks.comments',
            'tasks.copy',
        ],
        features: [
            'Models, hooks, scopes & route keys',
            'Relationships & eager counts',
            'Encrypted & JSON columns',
            'FirstOrCreate, Replicate, LockForUpdate & Increment',
        ],
    },
    {
        id: 'events',
        title: 'Events & real time',
        icon: Radio,
        summary:
            'Saving or deleting a model fires typed lifecycle events. Listeners record polymorphic activity and broadcast over Reverb so live Inertia props update every open tab automatically.',
        flow: [
            'Task saves to SQLite',
            'model.Updated[Task] fires',
            'Listener records activity & broadcasts',
            'Live props reload or push fresh data',
        ],
        files: [
            'events/events.go',
            'listeners/listeners.go',
            'routes/channels.go',
            'resources/js/hooks/useLiveEvent.ts',
        ],
        topics: [
            'events.flow',
            'events.actor',
            'events.client',
            'projects.tasks',
            'projects.stats',
            'projects.activity',
            'projects.presence',
            'tasks.comments',
            'layout.unread',
        ],
        features: [
            'Model events & sync/queued listeners',
            'Broadcasting, Reverb & presence channels',
            'Live props & BroadcastProps()',
        ],
    },
    {
        id: 'queues',
        title: 'Queues & workflows',
        icon: Workflow,
        summary:
            'Background jobs run across named queues (`default`, `webhooks`, `exports`) with chains, batches, debouncing, and middleware. Durable workflows suspend across days and restarts while waiting on humans.',
        flow: [
            'Request dispatches job or workflow',
            'Worker executes with middleware',
            'Durable steps run once & checkpoint',
            'Signed tokens resume waiting workflows',
        ],
        files: ['jobs/exports.go', 'jobs/maintenance.go', 'workflows/review_task.go', 'commands/schedule.go'],
        topics: [
            'projects.export',
            'projects.stats',
            'bg.batch',
            'bg.schedule',
            'bg.commands',
            'tasks.review',
            'auth.register',
            'reports.trend',
            'tasks.complete',
        ],
        features: [
            'Queued jobs, chains, batches, debounce & middleware',
            'Durable workflows (run.Go, Sleep, Inbox, ResumeURL)',
            'Scheduler & interactive console commands',
        ],
    },
    {
        id: 'messaging',
        title: 'Mail & notifications',
        icon: Bell,
        summary:
            'A single notification routes to email, the live custom Inbox channel, or both depending on user preferences. Mailables render HTML+text and preview live in the browser.',
        flow: [
            'Domain event fires',
            'Queued listener runs',
            'Notification picks channels per user',
            'Mail, Inbox row, or HMAC webhook sends',
        ],
        files: ['notifications/notifications.go', 'notifications/inbox.go', 'mails/mails.go'],
        topics: [
            'bg.mail',
            'inbox.channel',
            'inbox.scroll',
            'inbox.read',
            'projects.new-task',
            'projects.members',
            'tasks.complete',
        ],
        features: ['Mailables, previews & custom Notification channel'],
    },
    {
        id: 'storage',
        title: 'Cache, files & search',
        icon: Boxes,
        summary:
            'Keep KPIs instant with stale-while-revalidate caching, validate and virus-scan file uploads before writing to disk, and search tasks with `search.Query[models.Task]`.',
        flow: [
            'Check cache.Flexible first',
            'Sniff & scan uploads before storing',
            'Query search index scoped by project',
        ],
        files: [
            'handlers/dashboard/dashboard.go',
            'handlers/taskattachments/taskattachments.go',
            'handlers/search/search.go',
        ],
        topics: [
            'dashboard.stats',
            'projects.stats',
            'tasks.attachments',
            'tasks.scanner',
            'profile.update',
            'projects.export',
            'tasks.index',
            'search.index',
        ],
        features: ['Cache, Storage & Search'],
    },
    {
        id: 'pages',
        title: 'Inertia pages & props',
        icon: LayoutTemplate,
        summary:
            'Go handlers return `inertia.Props` and React renders them. Props can be eager, deferred in parallel groups, optional until visible, cached once, merged, scrolled, or live-bound to broadcasts.',
        flow: [
            'First paint renders essential props',
            'Deferred groups stream in parallel',
            'WhenVisible loads below-the-fold data',
            'Partial reloads refresh one prop',
        ],
        files: ['bootstrap/app.go', 'resources/js/app.tsx', 'resources/js/pages'],
        topics: [
            'app.bootstrap',
            'layout.shared',
            'dashboard.activity',
            'dashboard.insights',
            'dashboard.pulse',
            'dashboard.tips',
            'projects.activity',
            'inbox.scroll',
        ],
        features: [
            'Persistent layouts & shared data',
            'Deferred props & groups (<Deferred>)',
            '<WhenVisible> & Once props',
            '<InfiniteScroll> & Merge props',
            'Polling (usePoll)',
        ],
    },
    {
        id: 'forms',
        title: 'Forms & optimistic UI',
        icon: Rocket,
        summary:
            'Actions update the screen immediately via Inertia `optimistic` callbacks and roll back cleanly if the server rejects the mutation. Multi-form pages isolate errors with named error bags.',
        flow: [
            'User drags, clicks, or submits',
            '`optimistic` patches props immediately',
            'Request runs in background',
            'Server confirms or rolls back cleanly',
        ],
        files: [
            'resources/js/hooks/useTaskActions.ts',
            'resources/js/components/tasks',
            'resources/js/components/NewProjectDialog.tsx',
        ],
        topics: [
            'projects.board',
            'projects.create',
            'projects.new-task',
            'tasks.edit',
            'tasks.checklist',
            'tasks.comments',
            'tasks.attachments',
            'inbox.read',
            'layout.learning',
            'layout.flash',
        ],
        features: ['<Form>, useForm & Error bags', 'Optimistic updates', 'Flash toasts & networkError recovery'],
    },
    {
        id: 'navigation',
        title: 'Navigation & speed',
        icon: Gauge,
        summary:
            'Full SSR on the first request, hover prefetching with cache tags for the next click, persistent layouts that keep WebSockets alive, and View Transitions with zero layout shift.',
        flow: [
            'Server renders initial HTML (SSR)',
            'React hydrates over existing DOM',
            'Hover prefetches next page',
            'View Transition swaps content cleanly',
        ],
        files: ['resources/js/app.tsx', 'resources/js/layouts/AppLayout.tsx', 'resources/css/app.css'],
        topics: ['app.ssr', 'app.stability', 'layout.nav', 'projects.index', 'tasks.index'],
        features: ['Prefetching, cache tags & cache invalidation', 'useHttp, View Transitions & SSR'],
    },
    {
        id: 'platform',
        title: 'App structure & config',
        icon: Network,
        summary:
            'How the Go binary boots via `bootstrap.Options()`, registers swappable app services (`FileScanner`), evaluates global and per-user feature flags, and emits tracing spans.',
        flow: [
            'bootstrap.Options() configures app',
            'services.New builds shared services',
            'feature.Define evaluates flags',
            'tracing & Server-Timing observe requests',
        ],
        files: ['bootstrap/app.go', 'services/services.go', 'features/features.go'],
        topics: [
            'app.bootstrap',
            'admin.features',
            'layout.banner',
            'projects.board',
            'dashboard.insights',
            'tasks.scanner',
            'bg.tracing',
            'bg.commands',
        ],
        features: ['Feature flags, Service container & Tracing'],
    },
    {
        id: 'testing',
        title: 'Testing',
        icon: ShieldCheck,
        summary:
            'Feature tests run real HTTP requests against an in-memory SQLite database via `tests.New(t)` and assert Inertia props, error bags, queues, mail, and durable workflows.',
        flow: [
            'Seed or create models',
            'Act as a user with client.ActingAs',
            'Assert Inertia props or redirect',
            'Verify fakes & database rows',
        ],
        files: [
            'tests/feature/projects_and_tasks_test.go',
            'tests/feature/jobs_workflows_reports_test.go',
            'tests/feature/auth_test.go',
        ],
        topics: ['data.tests', 'data.schema', 'events.actor', 'reports.leaderboard'],
        features: ['HTTP feature tests & subsystem fakes'],
    },
];

export const scopeById = new Map(scopes.map((scope) => [scope.id, scope]));

export const topicsIn = (scope: Scope) => scope.topics.flatMap((id) => topicById.get(id) ?? []);

export const featuresIn = (scope: Scope): FeatureRow[] =>
    featureMatrix.filter((row) => scope.features.includes(row.feature));
