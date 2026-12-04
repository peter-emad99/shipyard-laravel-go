import type { CodeRef } from './source';

export interface DocLink {
    label: string;
    href: string;
}

export interface Topic {
    id: string;
    title: string;
    area: string;
    summary: string;
    page?: string;
    laravel: string[];
    inertia: string[];
    docs: DocLink[];
    refs: CodeRef[];
}

export interface FeatureRow {
    category: string;
    feature: string;
    side: 'Laravel' | 'Inertia';
    how: string;
    topics: string[];
}

const GO_DOCS = 'https://go.laravel.com/docs';
const INERTIA_DOCS = 'https://inertiajs.com';

const goDoc = (label: string, slug: string): DocLink => ({ label, href: `${GO_DOCS}/${slug}` });
const inertiaDoc = (label: string, slug: string): DocLink => ({ label, href: `${INERTIA_DOCS}/${slug}` });

export const topics: Topic[] = [
    // Application & Layout
    {
        id: 'app.bootstrap',
        title: 'App bootstrap & wiring',
        area: 'App & layout',
        summary:
            '`bootstrap/app.go` wires every subsystem in one `laravel.Options` struct: routes, middleware, database migrations, seeders, console commands, scheduler, event listeners, queued jobs, workflows, feature flags, Inertia shared props, and custom error rendering.',
        laravel: ['laravel.Options', 'services.New', 'inertia.Middleware', 'head.Config'],
        inertia: ['Shared props', 'History encryption', 'Server-side rendering'],
        docs: [goDoc('Application lifecycle', 'lifecycle'), inertiaDoc('Server-side setup', 'server-side-setup')],
        refs: [
            {
                path: 'bootstrap/app.go',
                anchor: 'func Options() laravel.Options {',
                note: 'Single entrypoint registering every framework feature.',
            },
            {
                path: 'routes/web.go',
                anchor: 'func Web(route *routing.Router, cfg *config.Config) {',
                lines: 42,
                note: 'Public, guest, auth, and admin route groups.',
            },
        ],
    },
    {
        id: 'layout.shared',
        title: 'Shared props & recent projects',
        area: 'App & layout',
        summary:
            '`share(r)` (passed as `inertia.Middleware{Share: share}`) runs on every Inertia response and attaches `auth` (user summary, admin and verified flags, preferences), `features` (global flags plus the user’s own), the session `status`, a live `unread` count, and `recent_projects` from the session. One-time toasts travel separately as Inertia flash data. The persistent `AppLayout` reads them without remounting between visits.',
        page: '/dashboard',
        laravel: ['inertia.Middleware{Share}', 'feature.All', 'feature.For(user).All', 'r.Session().Value'],
        inertia: ['Shared data', 'Persistent layouts', 'usePage()'],
        docs: [goDoc('Inertia', 'inertia'), inertiaDoc('Shared data', 'shared-data')],
        refs: [
            {
                path: 'bootstrap/app.go',
                anchor: 'func share(r *web.Request) (inertia.Props, error) {',
                note: 'Builds shared props for every Inertia page.',
            },
            {
                path: 'support/recent.go',
                anchor: 'func RememberRecentProject(r *web.Request, project *models.Project) {',
                note: 'Stores recently visited projects in the user session.',
            },
        ],
    },
    {
        id: 'layout.nav',
        title: 'Persistent layout & prefetched navigation',
        area: 'App & layout',
        summary:
            '`AppLayout` is assigned via `createInertiaApp({ layout })`, so navigating between pages never unmounts the sidebar, header, or WebSocket listeners. Links prefetch on hover and use View Transitions for smooth cross-fades.',
        page: '/dashboard',
        laravel: ['routing.Router'],
        inertia: ['Persistent layouts', '<Link prefetch>', 'View transitions'],
        docs: [inertiaDoc('Pages & layouts', 'pages'), inertiaDoc('Prefetching', 'prefetching')],
        refs: [
            {
                path: 'resources/js/app.tsx',
                anchor: 'createInertiaApp({',
                note: 'Assigns persistent layouts and global prefetch/transition defaults.',
            },
            {
                path: 'resources/js/layouts/AppLayout.tsx',
                anchor: 'export default function AppLayout(',
                lines: 45,
                note: 'Sidebar navigation, theme toggle, and user menu stay mounted across visits.',
            },
        ],
    },
    {
        id: 'layout.unread',
        title: 'Live unread Inbox badge',
        area: 'App & layout',
        summary:
            'The Inbox badge count is a live shared prop attached to the signed-in user’s private channel (`users.{id}`). Whenever an `InboxUpdated` event broadcasts, Inertia reloads only the badge count across all open tabs.',
        page: '/notifications',
        laravel: ['inertia.Lazy().LiveOn()', 'events.InboxUpdated', 'routing.Channels'],
        inertia: ['Live props', 'Partial reloads'],
        docs: [goDoc('Broadcasting', 'broadcasting'), goDoc('Inertia live props', 'inertia')],
        refs: [
            {
                path: 'events/events.go',
                anchor: 'type InboxUpdated struct {',
                lines: 14,
                note: 'Broadcasts on the user’s private channel.',
            },
            {
                path: 'routes/channels.go',
                anchor: 'func authorizeUser(r *web.Request) (bool, error) {',
                note: 'Only the signed-in user may subscribe to users.{id}.',
            },
        ],
    },
    {
        id: 'layout.learning',
        title: 'Learning mode & optimistic preferences',
        area: 'App & layout',
        summary:
            'Toggling Learning Mode calls `router.patch("/preferences", …, { optimistic })` so the dashed annotations flip instantaneously before the server updates the `db.JSON[Preferences]` column in SQLite. Guests fall back to `localStorage`.',
        page: '/learn',
        laravel: ['db.JSON[Preferences]', 'r.Validate[UpdatePreferencesForm]'],
        inertia: ['Optimistic updates', 'only: ["auth"]'],
        docs: [goDoc('Validation', 'validation'), inertiaDoc('Optimistic updates', 'optimistic-updates')],
        refs: [
            {
                path: 'handlers/preferences/preferences.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                note: 'Persists theme and learning mode in a typed JSON column.',
            },
            {
                path: 'resources/js/learn/LearningContext.tsx',
                anchor: 'export function LearningProvider(',
                note: 'Optimistically flips learning_mode for signed-in users or localStorage for guests.',
            },
        ],
    },
    {
        id: 'layout.flash',
        title: 'Flash toasts & network error handling',
        area: 'App & layout',
        summary:
            'Handlers attach one-time feedback with `inertia.Flash(r, "toast", "Project created.")` before redirecting. On the client, `AppLayout` watches `flash` and shows Sonner toasts, while `router.on("networkError")` turns a dropped connection into a friendly message.',
        page: '/dashboard',
        laravel: ['inertia.Flash'],
        inertia: ['Flash data', 'Global error events'],
        docs: [inertiaDoc('Flash data', 'shared-data')],
        refs: [
            {
                path: 'resources/js/layouts/AppLayout.tsx',
                anchor: 'useEffect(() => {',
                note: 'Turns server flash messages into Sonner toasts.',
            },
            {
                path: 'resources/js/app.tsx',
                anchor: "router.on('networkError'",
                lines: 12,
                note: 'Shows a friendly offline toast instead of a raw browser error.',
            },
        ],
    },
    {
        id: 'layout.banner',
        title: 'Global maintenance banner feature flag',
        area: 'App & layout',
        summary:
            '`features.MaintenanceBanner` is a global (`feature.Global`) flag evaluated in shared props. Flipping it in `/admin/features` toggles the announcement banner across every page immediately.',
        page: '/admin/features',
        laravel: ['feature.Define', 'feature.Global', 'feature.All'],
        inertia: ['Shared feature flags'],
        docs: [goDoc('Feature flags', 'feature-flags')],
        refs: [
            {
                path: 'features/features.go',
                anchor: 'var MaintenanceBanner =',
                note: 'Global feature flag scoped to the entire app.',
            },
        ],
    },

    // Public, Auth & Errors
    {
        id: 'public.about',
        title: 'Direct Inertia routes & HTTP cache headers',
        area: 'Public & auth',
        summary:
            '`/about` renders straight from the router without a handler function, wrapped in `middleware.CacheHeaders` for public HTTP caching. `/docs` uses `route.PermanentRedirect("/docs", "/learn")` for a 301 redirect.',
        page: '/about',
        laravel: ['route.Inertia', 'route.PermanentRedirect', 'middleware.CacheHeaders'],
        inertia: ['Static Inertia pages'],
        docs: [goDoc('Routing', 'routing')],
        refs: [
            {
                path: 'routes/web.go',
                anchor: 'route.PermanentRedirect',
                lines: 14,
                note: 'Permanent redirect and cached Inertia route.',
            },
        ],
    },
    {
        id: 'public.head',
        title: 'Server-driven <head> metadata',
        area: 'Public & auth',
        summary:
            'Page titles, meta descriptions, and Open Graph tags come from Go via `head.Config` and per-route `head.Merge`, so both initial SSR HTML and Inertia client visits stay in sync without duplicating `<Head>` tags everywhere.',
        page: '/about',
        laravel: ['head.Config', 'head.Merge', 'head.ErrorPage'],
        inertia: ['Server-driven <head>'],
        docs: [goDoc('Inertia', 'inertia')],
        refs: [
            {
                path: 'bootstrap/app.go',
                anchor: 'Head: head.Config{',
                lines: 16,
                note: 'Default title template and metadata.',
            },
            {
                path: 'handlers/projects/projects.go',
                anchor: 'head.Merge(r, head.Head{Title: project.Name',
                lines: 8,
                note: 'Per-project title and description.',
            },
        ],
    },
    {
        id: 'auth.login',
        title: 'Session login & manual rate limiting',
        area: 'Public & auth',
        summary:
            'Login validates credentials with `r.Validate[LoginForm]`, enforces per-email/IP lockout using `rate.Check` / `rate.Hit` / `rate.Clear`, and signs the user in via `auth.Attempt` with session regeneration.',
        page: '/login',
        laravel: ['auth.Attempt', 'rate.Check / Hit / Clear', 'transform:"lowercase"'],
        inertia: ['<Form>', 'Validation errors'],
        docs: [goDoc('Authentication', 'authentication'), goDoc('Rate limiting', 'rate-limiting')],
        refs: [
            {
                path: 'handlers/sessions/sessions.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Throttled login handler clearing limits on success.',
            },
            {
                path: 'resources/js/pages/auth/Login.tsx',
                anchor: 'export default function Login(',
                lines: 48,
                note: 'Clean Inertia <Form> with error feedback and demo shortcut.',
            },
        ],
    },
    {
        id: 'auth.register',
        title: 'Registration, terms rule & onboarding workflow',
        area: 'Public & auth',
        summary:
            'Creating an account validates `model.Unique[models.User]()`, `rule.Password`, `rule.Confirmed` and `rule.Accepted` (the terms checkbox), and sends a signed email-verification link. Creating the row fires `model.Created[models.User]`, and a listener starts the durable `OnboardUser` workflow.',
        page: '/register',
        laravel: ['model.Unique[models.User]()', 'rule.Password', 'rule.Accepted', 'workflow.StartOnce'],
        inertia: ['<Form>', 'resetOnError'],
        docs: [goDoc('Validation', 'validation'), goDoc('Workflows', 'workflows')],
        refs: [
            {
                path: 'handlers/registrations/registrations.go',
                anchor: 'type RegisterForm struct {',
                note: 'Typed registration input with terms acceptance.',
            },
            {
                path: 'workflows/onboard_user.go',
                anchor: 'func (w OnboardUser) Handle(run *workflow.Run) error {',
                note: 'Sends welcome mail, sleeps 48h durably, then checks if tips are needed.',
            },
        ],
    },
    {
        id: 'auth.password',
        title: 'Signed password reset flow',
        area: 'Public & auth',
        summary:
            'Forgot Password dispatches a time-limited token via `auth.SendResetLink`. Reset Password verifies the token, hashes the new password in a single `auth.ResetPassword` call, and redirects to `/login` with a status banner.',
        page: '/forgot-password',
        laravel: ['auth.SendResetLink', 'auth.ResetPassword'],
        inertia: ['<Form>', 'Flash status'],
        docs: [goDoc('Authentication', 'authentication')],
        refs: [
            {
                path: 'handlers/passwordresetlinks/passwordresetlinks.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Sends the password reset email.',
            },
            {
                path: 'handlers/newpasswords/newpasswords.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Validates token and rotates the password.',
            },
        ],
    },
    {
        id: 'auth.verify',
        title: 'Signed email verification links',
        area: 'Public & auth',
        summary:
            'Protected routes require `auth.RequireVerifiedEmail{}`. The verification link uses a cryptographic signature (`auth.VerifyEmail`); expired or tampered links return a friendly redirect back to `/verify-email` so the user can resend.',
        page: '/verify-email',
        laravel: ['auth.RequireVerifiedEmail', 'auth.VerifyEmail', 'auth.SendVerification'],
        inertia: ['<Form>', 'Status banner'],
        docs: [goDoc('Authentication', 'authentication')],
        refs: [
            {
                path: 'handlers/emailverifications/emailverifications.go',
                anchor: 'func Verify(r *web.Request) *web.Response {',
                note: 'Verifies signed email URL with graceful expired-link handling.',
            },
        ],
    },
    {
        id: 'errors.archived',
        title: 'Custom HTTP 423 domain error responder',
        area: 'Public & auth',
        summary:
            'Mutating an archived project returns `*support.ProjectArchivedError`, which implements `StatusCode() int` (423 Locked) and `Respond(*web.Request)` to render a dedicated Inertia error page with `head.ErrorPage`—or JSON for API clients.',
        laravel: ['web.Responder', 'StatusCode()', 'head.ErrorPage'],
        inertia: ['Custom error pages'],
        docs: [goDoc('Errors', 'errors')],
        refs: [
            {
                path: 'support/errors.go',
                anchor: 'type ProjectArchivedError struct {',
                note: 'Custom domain error that renders its own Inertia page.',
            },
        ],
    },
    {
        id: 'errors.throttle',
        title: 'Custom HTTP 429 rate-limit error page',
        area: 'Public & auth',
        summary:
            'When a throttled route rejects a request, `renderError` intercepts HTTP 429 and renders `Errors/TooManyAttempts` with the exact `retry_after` seconds so the UI can display a live countdown.',
        laravel: ['middleware.ThrottlePerMinute', 'renderError', 'head.ErrorPage'],
        inertia: ['Custom error pages'],
        docs: [goDoc('Rate limiting', 'rate-limiting')],
        refs: [
            {
                path: 'bootstrap/app.go',
                anchor: 'func renderError(r *web.Request, err error) *web.Response {',
                note: 'Renders custom Inertia pages for 429 and generic HTTP errors.',
            },
        ],
    },

    // Dashboard
    {
        id: 'dashboard.stats',
        title: 'Cached KPI stats (stale-while-revalidate)',
        area: 'Dashboard',
        summary:
            'Dashboard KPIs (your active projects, your open and overdue tasks, and what you finished this week) use `cache.Flexible(r, key, time.Minute, 10*time.Minute, …)`: fresh for a minute, then served stale while it refreshes in the background, for up to 10 minutes. The four counts run in parallel with `task.Run`. Creating, updating, archiving or deleting a project forgets your key with `actions.ForgetDashboardStats`; task changes simply wait for the next refresh.',
        page: '/dashboard',
        laravel: ['cache.Flexible', 'task.Run', 'model.Query', 'actions.ForgetDashboardStats'],
        inertia: ['Typed page props'],
        docs: [goDoc('Cache', 'cache')],
        refs: [
            {
                path: 'handlers/dashboard/dashboard.go',
                anchor: 'func computeStats(ctx context.Context, userID int64, isAdmin bool) (DashboardStats, error) {',
                note: 'Runs four counts in parallel: active projects, open, overdue, and done this week.',
            },
        ],
    },
    {
        id: 'dashboard.activity',
        title: 'Polymorphic activity feed (Deferred + Live)',
        area: 'Dashboard',
        summary:
            'Activity entries use a polymorphic `subject` (`*Project` or `*Task`), formatted on the server with `date.ForHumans` and loaded via `inertia.Defer(…, "feed")` so the KPIs paint first.',
        page: '/dashboard',
        laravel: ['model:"morph_to"', 'date.ForHumans', 'inertia.Defer'],
        inertia: ['<Deferred>', 'Skeleton fallbacks'],
        docs: [goDoc('Models & relationships', 'models'), inertiaDoc('Deferred props', 'deferred-props')],
        refs: [
            {
                path: 'models/activity.go',
                anchor: 'func DescribeActivity(ctx context.Context, a Activity) ActivityEntry {',
                note: 'Builds human-readable time and polymorphic subject links.',
            },
            {
                path: 'handlers/dashboard/dashboard.go',
                anchor: 'func dashboardActivities(',
                note: 'Eager-loads actor and polymorphic subject in one batch.',
            },
        ],
    },
    {
        id: 'dashboard.insights',
        title: 'Feature-flagged deferred insights charts',
        area: 'Dashboard',
        summary:
            'Status breakdown and busiest-project charts are gated behind the `dashboard_insights` feature flag and loaded in their own deferred group (`"insights"`), with `.Rescue(...)` fallback so a chart failure never breaks the dashboard.',
        page: '/dashboard',
        laravel: ['features.DashboardInsights', 'inertia.Defer().Rescue()'],
        inertia: ['<Deferred>', 'Deferred prop groups'],
        docs: [goDoc('Feature flags', 'feature-flags'), inertiaDoc('Deferred props', 'deferred-props')],
        refs: [
            {
                path: 'handlers/dashboard/dashboard.go',
                anchor: 'func computeInsights(',
                note: 'Computes grouped status counts (zero-padded) and the top 3 projects by open tasks.',
            },
            {
                path: 'features/features.go',
                anchor: 'var DashboardInsights =',
                note: 'Per-user feature flag gating the insights panel.',
            },
        ],
    },
    {
        id: 'dashboard.pulse',
        title: 'System pulse with usePoll()',
        area: 'Dashboard',
        summary:
            'System Pulse reads live queue depths (`Pending`, `Delayed`, `Reserved`) via `queue.From(ctx).Sizes(...)` inside an `inertia.Lazy` prop. On the client, `usePoll(5000, { only: ["pulse"] })` keeps it fresh, and Inertia slows polling down while the tab is in the background.',
        page: '/dashboard',
        laravel: ['queue.From(ctx).Sizes', 'inertia.Lazy'],
        inertia: ['usePoll()', 'Partial reloads'],
        docs: [goDoc('Queues', 'queues'), inertiaDoc('Polling', 'polling')],
        refs: [
            {
                path: 'handlers/dashboard/dashboard.go',
                anchor: '"pulse": inertia.Lazy(',
                lines: 16,
                note: 'Lazy prop reporting live server time and queue depths.',
            },
            {
                path: 'resources/js/pages/Dashboard.tsx',
                anchor: 'usePoll(5000',
                lines: 6,
                note: 'Polls only the pulse prop every 5s.',
            },
        ],
    },
    {
        id: 'dashboard.tips',
        title: 'Cached tips (inertia.Once)',
        area: 'Dashboard',
        summary:
            'Workflow tips are wrapped in `inertia.Once(...).For(24 * time.Hour)`, so Inertia sends them on the first visit and reuses the cached copy across subsequent dashboard navigations without resending the payload.',
        page: '/dashboard',
        laravel: ['inertia.Once().For()'],
        inertia: ['Once props'],
        docs: [inertiaDoc('Shared data & once props', 'shared-data')],
        refs: [
            {
                path: 'handlers/dashboard/dashboard.go',
                anchor: '"tips": inertia.Once(',
                lines: 22,
                note: 'Once prop cached client-side for 24 hours.',
            },
            {
                path: 'resources/js/pages/Dashboard.tsx',
                anchor: '<Explain id="dashboard.tips">',
                lines: 16,
                note: 'Renders cached tips cleanly inside a Panel.',
            },
        ],
    },

    // Projects
    {
        id: 'projects.index',
        title: 'Scoped project list, counts & prefetch cache tags',
        area: 'Projects',
        summary:
            'The list filters `archived_at` with `WhereNull` or `WhereNotNull` (from `?archived=`), limits non-admins with `WhereHas("members", …)`, eager-loads `.With("owner", "latest_task")` and counts `.WithCount("tasks", "open_tasks", "members")`. Routes bind `{project}` by `slug`. Project cards prefetch on hover with `cacheTags="projects"`.',
        page: '/projects',
        laravel: ['model.Query', 'WithCount', 'RouteKeyName()'],
        inertia: ['<Link prefetch cacheTags>', 'Partial reloads'],
        docs: [goDoc('Models & relationships', 'models'), inertiaDoc('Prefetching', 'prefetching')],
        refs: [
            {
                path: 'models/project.go',
                anchor: 'func (Project) RouteKeyName() string {',
                lines: 16,
                note: 'Binds {project} route parameter by slug.',
            },
            {
                path: 'handlers/projects/projects.go',
                anchor: 'func Index(r *web.Request) *web.Response {',
                note: 'Filters active or archived projects, with owner, latest task and counts.',
            },
        ],
    },
    {
        id: 'projects.create',
        title: 'Creating a project in a transaction',
        area: 'Projects',
        summary:
            'Submitting the New Project modal validates `StoreProjectForm` (including `crypt.Encrypted[string]` webhook secret storage) and calls `actions.CreateProject`, which inserts the project and owner membership atomically in `db.Transaction`.',
        page: '/projects',
        laravel: ['r.Validate[StoreProjectForm]', 'db.Transaction', 'crypt.Encrypted[string]'],
        inertia: ['<Form>', 'Dialog modal', 'resetOnSuccess'],
        docs: [goDoc('Database transactions', 'database'), goDoc('Validation', 'validation')],
        refs: [
            {
                path: 'actions/projects.go',
                anchor: 'func CreateProject(ctx context.Context, owner *models.User, project *models.Project) error {',
                note: 'Creates the project and attaches the creator as owner atomically.',
            },
            {
                path: 'resources/js/components/NewProjectDialog.tsx',
                anchor: 'export function NewProjectDialog(',
                lines: 45,
                note: 'Reusable modal dialog with shared ProjectFields.',
            },
        ],
    },
    {
        id: 'projects.policy',
        title: 'Typed project policies & 404 tenant hiding',
        area: 'Projects',
        summary:
            'Every project action checks a typed `auth.Ability[models.User]`: `ViewProject` (members), `UpdateProject` (owners and editors) and `ManageProject` (the owner). Each is a function that returns a closure. Non-members get `auth.DenyAsNotFound()` (404), so nobody can probe whether a slug exists; viewers get `auth.Deny(...)` (403).',
        page: '/projects',
        laravel: ['auth.Authorize', 'auth.Ability[User]', 'auth.DenyAsNotFound()'],
        inertia: ['can flags'],
        docs: [goDoc('Authorization', 'authorization')],
        refs: [
            {
                path: 'models/project.go',
                anchor: 'func (p Project) RoleOf(ctx context.Context, user *User) (MemberRole, bool, error) {',
                lines: 30,
                note: 'Role lookup and policy helpers on the Project model.',
            },
            {
                path: 'handlers/projects/projects.go',
                anchor: 'func RenderView(r *web.Request, view string) *web.Response {',
                lines: 32,
                note: 'Authorizes access and sends computed `can` booleans to React.',
            },
        ],
    },
    {
        id: 'projects.presence',
        title: 'Live viewer presence (Reverb presence channel)',
        area: 'Projects',
        summary:
            'Opening a project joins the `presence-projects.{id}.viewers` channel via Laravel Echo. `routes/channels.go` authorizes membership and returns a `*broadcast.Member` with the user’s name and avatar so everyone sees live avatars in the header.',
        page: '/projects',
        laravel: ['channel.Presence', 'broadcast.Member'],
        inertia: ['Laravel Echo', '<WhenMounted>'],
        docs: [goDoc('Broadcasting', 'broadcasting')],
        refs: [
            {
                path: 'routes/channels.go',
                anchor: 'func authorizeProjectViewers(r *web.Request) (*broadcast.Member, error) {',
                note: 'Authorizes the presence channel and supplies viewer metadata.',
            },
            {
                path: 'resources/js/components/Viewers.tsx',
                anchor: 'export function Viewers(',
                note: 'Subscribes to the presence channel and renders active viewer avatars.',
            },
        ],
    },
    {
        id: 'projects.export',
        title: 'Chained CSV export, SSE progress & streamed JSON',
        area: 'Projects',
        summary:
            'Clicking Export CSV dispatches a `queue.NewChain(WriteExport, EmailExport).Catch(ExportFailed)` on the `exports` queue. The menu subscribes to `/export/progress` (`web.StreamEvents` SSE) to stream live progress and download when ready; Stream JSON uses `web.JSONStream` to stream tasks with constant memory.',
        page: '/projects',
        laravel: ['queue.NewChain', 'web.StreamEvents', 'web.JSONStream', 'storage.From'],
        inertia: ['EventSource SSE', 'External download'],
        docs: [goDoc('Queues', 'queues'), goDoc('Responses', 'responses')],
        refs: [
            {
                path: 'handlers/projectexports/projectexports.go',
                anchor: 'func Show(r *web.Request) *web.Response {',
                note: 'Streams SSE progress events or downloads the completed CSV.',
            },
            {
                path: 'jobs/exports.go',
                anchor: 'func (j WriteExport) Handle(ctx context.Context) error {',
                lines: 45,
                note: 'Writes CSV to disk while updating cached progress.',
            },
        ],
    },
    {
        id: 'projects.archive',
        title: 'Archive & restore sub-resource',
        area: 'Projects',
        summary:
            'Archiving and restoring live in a focused `handlers/projectarchives` sub-resource (`POST` / `DELETE /projects/{project}/archive`) rather than adding custom verbs to the projects handler. Both fire `model.Updated` so open tabs refresh live.',
        page: '/projects',
        laravel: ['Sub-resource handler', 'model.Update', 'events.ProjectChanged'],
        inertia: ['ConfirmDialog', 'router.post / router.delete'],
        docs: [goDoc('Routing', 'routing')],
        refs: [
            {
                path: 'handlers/projectarchives/projectarchives.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Archives a project and returns a toast redirect.',
            },
        ],
    },
    {
        id: 'projects.stats',
        title: 'Debounced stats refresh & BroadcastProps',
        area: 'Projects',
        summary:
            'Project stats load via `inertia.Defer(..., "stats").LiveOn(projectChannel, events.ProjectStatsRefreshed{})`. Task changes dispatch a debounced `RefreshProjectStats` job that computes fresh counts and pushes them directly in the broadcast payload via `BroadcastProps()`—zero follow-up HTTP request.',
        page: '/projects',
        laravel: ['DebounceFor', 'BroadcastProps()', 'inertia.Defer().LiveOn()'],
        inertia: ['<Deferred>', 'Push-payload live props'],
        docs: [goDoc('Queues', 'queues'), goDoc('Inertia', 'inertia')],
        refs: [
            {
                path: 'jobs/maintenance.go',
                anchor: 'type RefreshProjectStats struct {',
                lines: 32,
                note: 'Debounced job recomputing stats and broadcasting fresh props.',
            },
            {
                path: 'events/events.go',
                anchor: 'type ProjectStatsRefreshed struct {',
                lines: 18,
                note: 'Implements BroadcastProps() to push stats straight to browsers.',
            },
        ],
    },
    {
        id: 'projects.members',
        title: 'Team membership, error bags & invite notifications',
        area: 'Projects',
        summary:
            'Project members use a `belongs_to_many` relationship with a typed `Membership` join row (`role`). Inviting a member validates into the `"invite"` error bag (`r.ValidateIn`), attaches the user, and sends an `InboxNotice` notification.',
        page: '/projects',
        laravel: ['model:"belongs_to_many"', 'r.ValidateIn("invite")', 'notification.Send'],
        inertia: ['<Form errorBag="invite">', 'Optimistic updates'],
        docs: [goDoc('Models & relationships', 'models'), goDoc('Notifications', 'notifications')],
        refs: [
            {
                path: 'handlers/projectmembers/projectmembers.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Validates into the invite error bag and notifies the added member.',
            },
        ],
    },
    {
        id: 'projects.activity',
        title: 'Live project activity timeline',
        area: 'Projects',
        summary:
            'Project activity is an `inertia.Optional` prop: it isn’t sent with the page at all. The client’s `<WhenVisible data="activity">` asks for it once the timeline scrolls into view, and `.LiveOn(…, events.TaskChanged{}, events.ProjectChanged{})` keeps it fresh afterwards.',
        page: '/projects',
        laravel: ['inertia.Optional().LiveOn()', 'models.DescribeActivities'],
        inertia: ['<WhenVisible>', 'Live props'],
        docs: [goDoc('Inertia', 'inertia')],
        refs: [
            {
                path: 'handlers/projects/projects.go',
                anchor: 'func projectActivities(',
                note: 'Loads recent project & task activities with actor and subject.',
            },
        ],
    },
    {
        id: 'projects.new-task',
        title: 'Creating tasks with date & exists rules',
        area: 'Projects',
        summary:
            'New tasks validate against `rule.TodayOrAfter` (due date) and `model.Exists[models.User]()` (assignee) inside the `"task"` error bag, trigger `TaskAssigned` if assigned to someone else, and clear the dialog on success.',
        page: '/projects',
        laravel: ['rule.TodayOrAfter', 'model.Exists[models.User]()', 'r.ValidateIn("task")'],
        inertia: ['<Form errorBag="task">', 'DatePicker', 'OptionSelect'],
        docs: [goDoc('Validation', 'validation')],
        refs: [
            {
                path: 'handlers/projecttasks/projecttasks.go',
                anchor: 'type StoreTaskForm struct {',
                note: 'Typed task creation form with existence and date rules.',
            },
        ],
    },
    {
        id: 'projects.board',
        title: 'Feature-flagged Kanban board with drag & drop',
        area: 'Projects',
        summary:
            'The Board view is guarded by `features.KanbanBoard`. Dragging a card between columns—or moving it from the card menu—calls `useTaskActions.move()` with Inertia `optimistic` updates so the card snaps to its new column instantaneously and rolls back on error.',
        page: '/projects',
        laravel: ['features.KanbanBoard', 'handlers/projectboard'],
        inertia: ['Optimistic updates', 'HTML5 drag & drop', 'Partial reloads'],
        docs: [goDoc('Feature flags', 'feature-flags'), inertiaDoc('Optimistic updates', 'optimistic-updates')],
        refs: [
            {
                path: 'resources/js/components/tasks/TaskBoard.tsx',
                anchor: 'export function TaskBoard(',
                lines: 50,
                note: '4-column drag-and-drop Kanban board with instant optimistic moves.',
            },
            {
                path: 'resources/js/hooks/useTaskActions.ts',
                anchor: 'export function useTaskActions(',
                note: 'Shared optimistic status, completion, priority, and delete actions.',
            },
        ],
    },
    {
        id: 'projects.tasks',
        title: 'Live throttled task list & table view',
        area: 'Projects',
        summary:
            'Project tasks are an `inertia.Lazy` prop with `.LiveOn(projectChannel, events.TaskChanged{}).Throttle(time.Second)`, coalescing rapid teammate edits into at most one partial reload per second.',
        page: '/projects',
        laravel: ['inertia.Lazy().LiveOn().Throttle()'],
        inertia: ['Live props', 'Optimistic checkboxes'],
        docs: [goDoc('Inertia', 'inertia')],
        refs: [
            {
                path: 'handlers/projects/projects.go',
                anchor: '"tasks": inertia.Lazy(',
                lines: 18,
                note: 'Throttled live prop scoped to the project channel.',
            },
            {
                path: 'resources/js/components/tasks/TaskTable.tsx',
                anchor: 'export function TaskTable(',
                lines: 45,
                note: 'Interactive task table with inline completion, status menu, and priority badges.',
            },
        ],
    },
    {
        id: 'projects.edit',
        title: 'Project settings & encrypted webhook secrets',
        area: 'Projects',
        summary:
            'Project settings use `UpdateProjectForm` to update name, color, description, webhook URL, and an optional HMAC secret stored via `crypt.Encrypted[string]` (never leaked back in JSON responses).',
        page: '/projects',
        laravel: ['crypt.Encrypted[string]', 'auth.Authorize(r, models.UpdateProject)'],
        inertia: ['<Form>', 'Color swatches'],
        docs: [goDoc('Encryption', 'encryption')],
        refs: [
            {
                path: 'handlers/projects/projects.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                note: 'Updates project metadata and encrypts webhook secret when provided.',
            },
        ],
    },

    // Tasks
    {
        id: 'tasks.index',
        title: 'Filtered, searchable & paginated task directory',
        area: 'Tasks',
        summary:
            'Combines `r.Query[IndexFilters]()` (`q`, `status`, `priority`, `scope`), `model.Query` filters, `search.Query[models.Task]` for text search, and `page.WithQueryString().OnEachSide(1)`. Creating a task from a project uses `useHttp` to fetch that project’s assignable members.',
        page: '/tasks',
        laravel: ['r.Query[IndexFilters]', 'search.Query[models.Task]', 'WithQueryString'],
        inertia: ['useHttp()', 'Pagination', 'Client-side filter sync'],
        docs: [goDoc('Search', 'search'), goDoc('Pagination', 'pagination')],
        refs: [
            {
                path: 'handlers/tasks/tasks.go',
                anchor: 'func Index(r *web.Request) *web.Response {',
                note: 'Switches seamlessly between search engine and SQL filter query.',
            },
            {
                path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx',
                anchor: 'const people = useHttp',
                lines: 20,
                note: 'Uses useHttp to fetch the project’s members as JSON.',
            },
        ],
    },
    {
        id: 'tasks.edit',
        title: 'Partial PATCH updates with Sometimes[T]',
        area: 'Tasks',
        summary:
            '`UpdateTaskForm` uses `validation.Sometimes[T]` for every field so status moves, priority changes, reassignments, and body edits all share one `PATCH /tasks/{task}` endpoint without overwriting omitted fields.',
        page: '/tasks',
        laravel: ['validation.Sometimes[T]', 'actions.HandleTaskTransition'],
        inertia: ['Optimistic updates', 'Inline editing'],
        docs: [goDoc('Validation', 'validation')],
        refs: [
            {
                path: 'handlers/tasks/tasks.go',
                anchor: 'type UpdateTaskForm struct {',
                lines: 30,
                note: 'Every field distinguishes omitted vs explicit null/value.',
            },
            {
                path: 'handlers/tasks/tasks.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                lines: 48,
                note: 'Applies only present fields and runs transition side-effects.',
            },
        ],
    },
    {
        id: 'tasks.checklist',
        title: 'Nested slice validation & checklist sync',
        area: 'Tasks',
        summary:
            'Checklists submit an array of items in the `"checklist"` error bag. Each item is a `ChecklistItemForm` with its own `Rules` method, and the framework checks every element with it (errors come back as `items.0.title`). Items are replaced atomically inside `db.Transaction`, and progress updates optimistically as you tick boxes.',
        page: '/tasks',
        laravel: ['nested Rules()', 'r.ValidateIn("checklist")', 'db.Transaction'],
        inertia: ['Optimistic checklist toggles', 'Error bags'],
        docs: [goDoc('Validation', 'validation')],
        refs: [
            {
                path: 'handlers/taskchecklists/taskchecklists.go',
                anchor: 'type UpdateChecklistForm struct {',
                lines: 24,
                note: 'The item struct has its own Rules, applied to every element.',
            },
            {
                path: 'actions/tasks.go',
                anchor: 'func ReplaceChecklist(',
                note: 'Replaces checklist items inside a single transaction.',
            },
        ],
    },
    {
        id: 'tasks.comments',
        title: 'Live comments, merge-prepend & idempotent likes',
        area: 'Tasks',
        summary:
            'Comments are a lazy prop built with `.Merge().MatchOn("id")`, so loading older history merges into the list; when the request asks for older comments, `.Prepend()` puts them first. They refresh live on `CommentPosted` / `CommentDeleted`, and likes are race-free with `model.FirstOrCreate` + `LockForUpdate` + `Increment`.',
        page: '/tasks',
        laravel: [
            'inertia.Lazy().Merge().MatchOn()',
            '.Prepend()',
            'model.FirstOrCreate',
            'LockForUpdate',
            'Increment',
        ],
        inertia: ['Merge props', 'Live props', 'Optimistic likes'],
        docs: [goDoc('Inertia', 'inertia'), goDoc('Database', 'database')],
        refs: [
            {
                path: 'handlers/tasks/tasks.go',
                anchor: 'func loadCommentsWindow(',
                note: 'Loads paginated comment windows.',
            },
            {
                path: 'handlers/commentlikes/commentlikes.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Idempotent like counter with row-level lock.',
            },
        ],
    },
    {
        id: 'tasks.complete',
        title: 'Complete/reopen sub-resource & webhooks',
        area: 'Tasks',
        summary:
            '`POST / DELETE /tasks/{task}/completion` flips completion through `actions.CompleteTask`, which dispatches `events.TaskCompleted`. A queued listener then dispatches `DeliverWebhook` when the project has a webhook URL: HMAC-SHA256 signed, rate-limited per project by job middleware, retried with backoff, with a `Failed` hook.',
        page: '/tasks',
        laravel: ['Sub-resource handler', 'events.TaskCompleted', 'jobs.DeliverWebhook'],
        inertia: ['Optimistic toggle', 'Flash toast'],
        docs: [goDoc('Events', 'events'), goDoc('HTTP client', 'http-client')],
        refs: [
            {
                path: 'handlers/taskcompletions/taskcompletions.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Marks a task done and flashes confirmation.',
            },
            {
                path: 'jobs/webhooks.go',
                anchor: 'func (j DeliverWebhook) Handle(ctx context.Context) error {',
                lines: 42,
                note: 'Signs JSON payload with HMAC-SHA256 and posts with retries.',
            },
        ],
    },
    {
        id: 'tasks.review',
        title: 'Durable multi-step review workflow',
        area: 'Tasks',
        summary:
            'Moving a task to Review (status `review`) starts `workflows.ReviewTask`: it runs automated checks in parallel (`run.Go`), waits on durable tokens (`run.Inbox`) for up to 3 days across restarts, generates signed email approval links (`workflow.ResumeURL`), and requires conditional notes (`rule.When`) when requesting changes.',
        page: '/tasks',
        laravel: ['workflow.StartOnce', 'run.Go', 'run.Inbox', 'workflow.ResumeURL', 'rule.When'],
        inertia: ['Live review state', 'Error bags'],
        docs: [goDoc('Workflows', 'workflows')],
        refs: [
            {
                path: 'workflows/review_task.go',
                anchor: 'func (w ReviewTask) Handle(run *workflow.Run) error {',
                lines: 65,
                note: 'Parallel checks, durable human-in-the-loop inbox, and completion.',
            },
            {
                path: 'handlers/taskreviews/taskreviews.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Resumes the paused workflow token with the reviewer decision.',
            },
        ],
    },
    {
        id: 'tasks.attachments',
        title: 'File uploads, byte-sniffed validation & virus scanning',
        area: 'Tasks',
        summary:
            'Uploads validate MIME/extension via custom `rules.AttachmentFile` (sniffing real file bytes, not trusting filenames), run through the injectable `services.FileScanner` (rejecting EICAR test signatures), and persist to `storage.From(r)` with progress bars via `useForm`.',
        page: '/tasks',
        laravel: ['rules.AttachmentFile', 'services.FileScanner', 'storage.From'],
        inertia: ['useForm progress', 'Multipart upload', 'Error bags'],
        docs: [goDoc('Filesystem', 'filesystem'), goDoc('Validation', 'validation')],
        refs: [
            {
                path: 'rules/attachment_file.go',
                anchor: 'func (AttachmentFile) Validate(',
                note: 'Custom validation rule checking sniffed bytes and UTF-8 text.',
            },
            {
                path: 'handlers/taskattachments/taskattachments.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                lines: 56,
                note: 'Scans uploaded bytes and stores them safely on disk.',
            },
        ],
    },
    {
        id: 'tasks.copy',
        title: 'Duplicating a task with model.Replicate',
        area: 'Tasks',
        summary:
            '`POST /tasks/{task}/copy` clones the task with `model.Replicate`, resets status and timestamps, copies every checklist item inside `db.Transaction`, and redirects directly to the new task.',
        page: '/tasks',
        laravel: ['model.Replicate', 'db.Transaction'],
        inertia: ['router.post'],
        docs: [goDoc('Models & relationships', 'models')],
        refs: [
            {
                path: 'actions/tasks.go',
                anchor: 'func DuplicateTask(',
                note: 'Replicates the task and clones its checklist atomically.',
            },
        ],
    },

    // Reports, Search, Inbox, Profile, Admin
    {
        id: 'reports.throughput',
        title: 'Daily throughput & running total (Window function)',
        area: 'Reports',
        summary:
            'Aggregates daily completed tasks in a CTE and uses `sum(completed) over (order by day)` to compute a cumulative total, rendered as a dual-series SVG chart.',
        page: '/reports',
        laravel: ['db.Select[ThroughputPoint]', 'tracing.Start', 'inertia.Defer'],
        inertia: ['<Deferred>', 'Custom SVG charts'],
        docs: [goDoc('Database', 'database')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func DailyThroughput(ctx context.Context, user *models.User) ([]ThroughputPoint, error) {',
                note: 'CTE + window function with Go gap-filling.',
            },
        ],
    },
    {
        id: 'reports.trend',
        title: '30-day backlog trend from nightly snapshots',
        area: 'Reports',
        summary:
            'Plots open vs done tasks over 30 days from the `project_snapshots` table populated nightly by the scheduled `SnapshotProjects` upsert job.',
        page: '/reports',
        laravel: ['db.Select[TrendPoint]', 'jobs.SnapshotProjects', 'schedule.Schedule'],
        inertia: ['<Deferred>', 'Dual-line chart'],
        docs: [goDoc('Scheduling', 'scheduling')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func Trend(ctx context.Context, user *models.User) ([]TrendPoint, error) {',
                note: 'Sums daily project snapshots across active projects.',
            },
            {
                path: 'jobs/maintenance.go',
                anchor: 'type SnapshotProjects struct{}',
                lines: 36,
                note: 'Nightly job upserting per-project counts.',
            },
        ],
    },
    {
        id: 'reports.cte',
        title: '14-day workload forecast (Recursive CTE)',
        area: 'Reports',
        summary:
            'Generates the next 14 calendar days directly inside SQLite using `WITH RECURSIVE`, left-joins due open tasks, and returns zero-filled daily counts.',
        page: '/reports',
        laravel: ['db.Select[WorkloadPoint]', 'WITH RECURSIVE CTE', 'db.In'],
        inertia: ['<Deferred>', 'Bar chart'],
        docs: [goDoc('Database', 'database')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func Workload(ctx context.Context, user *models.User) ([]WorkloadPoint, error) {',
                note: 'Recursive CTE producing a gap-free 14-day schedule.',
            },
        ],
    },
    {
        id: 'reports.leaderboard',
        title: '30-day contributor leaderboard (RANK window)',
        area: 'Reports',
        summary:
            'Computes conditional completed and open counts in a single scan and ranks teammates with `rank() over (order by completed desc, open asc)`.',
        page: '/reports',
        laravel: ['db.Select[LeaderboardEntry]', 'RANK() OVER', 'HAVING'],
        inertia: ['<Deferred>', 'Ranked table'],
        docs: [goDoc('Database', 'database')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func Leaderboard(ctx context.Context, user *models.User) ([]LeaderboardEntry, error) {',
                note: 'Conditional aggregation plus SQL RANK().',
            },
        ],
    },
    {
        id: 'reports.attention',
        title: 'Overdue & stale task alerts (UNION ALL)',
        area: 'Reports',
        summary:
            'Combines overdue tasks and 7-day-stale in-progress tasks into one alert list (up to 8) using `UNION ALL`. The second branch excludes overdue tasks, so the two never overlap.',
        page: '/reports',
        laravel: ['db.Select[AttentionItem]', 'UNION ALL'],
        inertia: ['<Deferred>', 'Alert list'],
        docs: [goDoc('Database', 'database')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func NeedsAttention(ctx context.Context, user *models.User) ([]AttentionItem, error) {',
                note: 'Unions overdue and stale tasks in one SQL query.',
            },
        ],
    },
    {
        id: 'reports.activity',
        title: 'Latest event per project (Greatest-N-per-group)',
        area: 'Reports',
        summary:
            'Unions project and task activity IDs, takes `max(activity_id)` per project, and left-joins back to projects so even quiet projects appear with zero N+1 queries.',
        page: '/reports',
        laravel: ['db.Select[LatestProjectActivity]', 'UNION ALL', 'LEFT JOIN'],
        inertia: ['<Deferred>'],
        docs: [goDoc('Database', 'database')],
        refs: [
            {
                path: 'reports/reports.go',
                anchor: 'func LatestActivity(ctx context.Context, user *models.User) ([]LatestProjectActivity, error) {',
                note: 'Solves latest-row-per-group in one query.',
            },
        ],
    },
    {
        id: 'search.index',
        title: 'Global search with search.Query & scoped projects',
        area: 'Search & inbox',
        summary:
            'Global search runs `search.Query[models.Task]` scoped with `.WhereIn("project_id", ids)` alongside a project name/description lookup, debounced from the UI with `router.get(..., { replace: true, only: ["results", "q"] })`.',
        page: '/search',
        laravel: ['search.Query[models.Task]', 'r.Query[Query]'],
        inertia: ['Debounced search', 'Partial reloads'],
        docs: [goDoc('Search', 'search')],
        refs: [
            {
                path: 'handlers/search/search.go',
                anchor: 'func Index(r *web.Request) *web.Response {',
                note: 'Searches accessible tasks via search.Query and projects via model.Query.',
            },
        ],
    },
    {
        id: 'inbox.scroll',
        title: 'Cursor-paginated InfiniteScroll inbox',
        area: 'Search & inbox',
        summary:
            'The Inbox uses cursor pagination wrapped in `inertia.Scroll` on the server and `<InfiniteScroll data="items">` on the client so older notifications append seamlessly as you scroll.',
        page: '/notifications',
        laravel: ['CursorPaginate', 'inertia.Scroll'],
        inertia: ['<InfiniteScroll>'],
        docs: [goDoc('Pagination', 'pagination'), inertiaDoc('Infinite scroll', 'infinite-scroll')],
        refs: [
            {
                path: 'handlers/notifications/notifications.go',
                anchor: 'func Index(r *web.Request) *web.Response {',
                note: 'Cursor-paginated notifications wrapped in inertia.Scroll.',
            },
        ],
    },
    {
        id: 'inbox.read',
        title: 'Optimistic mark-as-read & mark-all-read',
        area: 'Search & inbox',
        summary:
            'Marking one or all notifications read runs an optimistic Inertia update that clears the unread highlight and decrements the header badge immediately while `POST /notifications/read` updates SQLite and broadcasts `InboxUpdated`.',
        page: '/notifications',
        laravel: ['handlers/readnotifications', 'events.InboxUpdated'],
        inertia: ['Optimistic updates'],
        docs: [inertiaDoc('Optimistic updates', 'optimistic-updates')],
        refs: [
            {
                path: 'handlers/readnotifications/readnotifications.go',
                anchor: 'func Store(r *web.Request) *web.Response {',
                note: 'Marks one or all notifications read and broadcasts updated unread count.',
            },
        ],
    },
    {
        id: 'inbox.channel',
        title: 'Custom Inbox notification channel',
        area: 'Search & inbox',
        summary:
            'Shipyard registers a custom `notification.NewChannel` that writes an `InboxItem` row and broadcasts `InboxUpdated`. Notifications choose mail, inbox, or both per user in one `Messages(user)` method.',
        page: '/notifications',
        laravel: ['notification.NewChannel', 'notification.Messages'],
        inertia: ['Live unread count'],
        docs: [goDoc('Notifications', 'notifications')],
        refs: [
            {
                path: 'notifications/inbox.go',
                anchor: 'func sendInbox(ctx context.Context, userID int64, msg InboxMessage) error {',
                note: 'Persists inbox notifications and broadcasts live badge updates.',
            },
            {
                path: 'notifications/notifications.go',
                anchor: 'type TaskAssignedNotice struct {',
                lines: 26,
                note: 'Routes one notification to both mail and custom inbox channels.',
            },
        ],
    },
    {
        id: 'profile.update',
        title: 'Profile update, avatar upload & isolated error bags',
        area: 'Profile & admin',
        summary:
            'Profile settings share one page with four separate forms (`profile`, `password`, `sessions`, `delete`), each isolated with `r.ValidateIn` + `errorBag` so validation errors never bleed across cards.',
        page: '/profile',
        laravel: ['r.ValidateIn("profile")', 'storage.From', 'transform:"lowercase"'],
        inertia: ['<Form errorBag>', 'Multipart avatar upload'],
        docs: [goDoc('Validation', 'validation'), inertiaDoc('Forms', 'forms')],
        refs: [
            {
                path: 'handlers/profile/profile.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                note: 'Updates name, email, and optional avatar image.',
            },
        ],
    },
    {
        id: 'profile.security',
        title: 'Password rotation, other sessions & account deletion',
        area: 'Profile & admin',
        summary:
            'Changing your password validates the old one with the `auth.CurrentPassword` rule, then `auth.UpdatePassword` hashes and saves the new one and destroys every other session. Signing out other devices confirms your password the same way and calls `auth.UpdatePassword` with it again, which logs out every other browser. Deleting your account also confirms your password first.',
        page: '/profile',
        laravel: ['auth.CurrentPassword', 'auth.UpdatePassword'],
        inertia: ['<Form errorBag>', 'ConfirmDialog'],
        docs: [goDoc('Authentication', 'authentication')],
        refs: [
            {
                path: 'handlers/passwords/passwords.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                note: 'Verifies current password before hashing the new one.',
            },
            {
                path: 'handlers/othersessions/othersessions.go',
                anchor: 'func Destroy(r *web.Request) *web.Response {',
                note: 'Invalidates sessions on all other browsers/devices.',
            },
        ],
    },
    {
        id: 'profile.api',
        title: 'Stateless SHA-256 Bearer API tokens & custom guard',
        area: 'Profile & admin',
        summary:
            'API tokens are generated as random bytes, shown once via session flash, and stored only as SHA-256 hashes. `/api/*` authenticates via a custom `auth.Via(support.AuthenticateBearer)` request guard.',
        page: '/profile',
        laravel: ['auth.Via', 'support.IssueAPIToken', 'handlers/api'],
        inertia: ['One-time flash token reveal'],
        docs: [goDoc('Authentication', 'authentication')],
        refs: [
            {
                path: 'support/apitoken.go',
                anchor: 'func AuthenticateBearer(r *web.Request) (*models.User, error) {',
                note: 'Stateless Bearer token lookup by SHA-256 hash.',
            },
            {
                path: 'handlers/api/api.go',
                anchor: 'func Tasks(r *web.Request) *web.Response {',
                note: 'JSON API endpoint returning assigned open tasks.',
            },
        ],
    },
    {
        id: 'admin.features',
        title: 'Admin feature flag overrides (global, everyone & per-user)',
        area: 'Profile & admin',
        summary:
            'Protected by `middleware.EnsureAdmin`, the feature flag panel reads all registered flags with `feature.All(r)` and `feature.For(user).All(r)` and toggles them globally, for everyone, or for the current admin.',
        page: '/admin/features',
        laravel: ['feature.All', 'feature.For(user).Set', 'middleware.EnsureAdmin'],
        inertia: ['Optimistic switches'],
        docs: [goDoc('Feature flags', 'feature-flags')],
        refs: [
            {
                path: 'handlers/adminfeatures/adminfeatures.go',
                anchor: 'func Update(r *web.Request) *web.Response {',
                note: 'Updates global, everyone, or per-user feature flag state.',
            },
        ],
    },
    {
        id: 'admin.users',
        title: 'Admin user directory with search & pagination',
        area: 'Profile & admin',
        summary:
            'Lists users with `?q=` search and paginated results preserving the query string (`page.WithQueryString().OnEachSide(1)`), protected by `middleware.EnsureAdmin`.',
        page: '/admin/users',
        laravel: ['middleware.EnsureAdmin', 'Paginate', 'WithQueryString'],
        inertia: ['Pagination', 'Partial reloads'],
        docs: [goDoc('Pagination', 'pagination')],
        refs: [
            {
                path: 'handlers/adminusers/adminusers.go',
                anchor: 'func Index(r *web.Request) *web.Response {',
                note: 'Paginated admin user search.',
            },
        ],
    },

    // Deep-dive Backend & Frontend Architecture topics (shown in Learning Hub scopes)
    {
        id: 'data.schema',
        title: 'Forward-only SQL migrations & schema builder',
        area: 'Backend deep dive',
        summary:
            'Database schema is defined in Go using `schema.Create` with foreign keys, composite unique constraints, and indexes, registered as forward-only `db.Migration` slices in `database/migrations/`.',
        laravel: ['schema.Create', 'db.Migration', 'sqlite.Driver'],
        inertia: [],
        docs: [goDoc('Migrations', 'migrations')],
        refs: [
            {
                path: 'database/migrations/0001_01_01_000004_create_shipyard_tables.go',
                anchor: 'func createShipyardTables(ctx context.Context) error {',
                lines: 55,
                note: 'Creates projects, tasks, comments, attachments, activities, and snapshots.',
            },
        ],
    },
    {
        id: 'data.tests',
        title: 'Feature tests with subsystem fakes',
        area: 'Backend deep dive',
        summary:
            'Every feature is verified with real HTTP requests through `tests.New(t)` (a `*laraveltest.Client`) and framework fakes (`mailtest`, `notificationtest`, `workflowtest`, `httpclienttest`), asserting Inertia component names, props, validation bags, and database state.',
        laravel: ['laraveltest.Client', 'AssertInertia', 'AssertInvalidIn', 'workflowtest'],
        inertia: ['Inertia test assertions'],
        docs: [goDoc('Testing', 'testing')],
        refs: [
            {
                path: 'tests/feature/projects_and_tasks_test.go',
                anchor: 'func TestProjectsCRUDArchiveAndAuthorization(t *testing.T) {',
                lines: 50,
                note: 'End-to-end feature test verifying CRUD, archiving, and 404 tenant isolation.',
            },
            {
                path: 'tests/feature/jobs_workflows_reports_test.go',
                anchor: 'func TestReviewTaskWorkflowCollectsTwoApprovalsAndCompletesTask(t *testing.T) {',
                lines: 50,
                note: 'Tests the durable ReviewTask workflow with simulated checks and two approvals.',
            },
        ],
    },
    {
        id: 'events.flow',
        title: 'Model lifecycle events & queued listeners',
        area: 'Backend deep dive',
        summary:
            'Saving or deleting a model fires typed events (`model.Created[T]`, `model.Updated[T]`, `model.Deleted[T]`). Synchronous listeners record activity and broadcast changes; queued listeners deliver notifications and webhooks off the request path.',
        laravel: ['model.Created / Updated / Deleted', 'laravel.Listen', 'laravel.ListenQueued'],
        inertia: ['Live prop reloads'],
        docs: [goDoc('Events', 'events')],
        refs: [
            {
                path: 'listeners/listeners.go',
                anchor: 'func recordTaskUpdated(ctx context.Context, evt model.Updated[models.Task]) error {',
                note: 'Records activity, clears caches, debounces stats, and broadcasts TaskChanged.',
            },
        ],
    },
    {
        id: 'events.actor',
        title: 'Actor attribution across HTTP, jobs & workflows',
        area: 'Backend deep dive',
        summary:
            '`middleware.RememberActor` stores the signed-in user ID in `context.Context` via `support.WithActor`. Listeners and workflows read `support.ActorID(ctx)` so every activity log entry and live toast knows who made the change.',
        laravel: ['context.Context', 'middleware.RememberActor'],
        inertia: ['Live event attribution'],
        docs: [goDoc('Middleware', 'middleware')],
        refs: [
            {
                path: 'middleware/middleware.go',
                anchor: 'func RememberActor(r *web.Request, next web.Next) *web.Response {',
                note: 'Attaches the authenticated user ID to request context.',
            },
            {
                path: 'support/actor.go',
                anchor: 'func WithActor(ctx context.Context, userID int64) context.Context {',
                note: 'Context helpers for actor attribution.',
            },
        ],
    },
    {
        id: 'events.client',
        title: 'Subscribing to broadcasts on the frontend',
        area: 'Backend deep dive',
        summary:
            'Beyond automatic live props, `useLiveEvent` wraps Laravel Echo private channels so pages can react to `TaskChanged` or `CommentPosted` with subtle real-time teammate toasts.',
        laravel: ['broadcast.Channel', 'Reverb'],
        inertia: ['Laravel Echo', 'useLiveEvent'],
        docs: [goDoc('Broadcasting', 'broadcasting')],
        refs: [
            {
                path: 'resources/js/hooks/useLiveEvent.ts',
                anchor: 'export function useLiveEvent<',
                note: 'Subscribes cleanly to a private Echo channel inside a React effect.',
            },
        ],
    },
    {
        id: 'bg.batch',
        title: 'Job batches, chains & queue middleware',
        area: 'Backend deep dive',
        summary:
            'Due-soon reminders fan out in a `queue.NewBatch` with a `Finally` callback, exports run in a `queue.NewChain` with `withoutOverlapping` middleware, and webhooks enforce per-project rate limits via `queue.Middleware`.',
        laravel: ['queue.NewBatch', 'queue.NewChain', 'queue.Middleware'],
        inertia: [],
        docs: [goDoc('Queues', 'queues')],
        refs: [
            {
                path: 'jobs/maintenance.go',
                anchor: 'func (SendDueReminders) Handle(ctx context.Context) error {',
                note: 'Fans out due-soon reminders as a tracked batch.',
            },
            {
                path: 'jobs/middleware.go',
                anchor: 'func withoutOverlapping(key string) queue.Middleware {',
                note: 'Cache-lock overlap guard and per-project webhook rate limiter.',
            },
        ],
    },
    {
        id: 'bg.schedule',
        title: 'Scheduled tasks & named jobs',
        area: 'Backend deep dive',
        summary:
            '`commands/schedule.go` registers recurring work: due-soon reminders at 08:00 and project snapshots at 23:55 (named jobs, `OnOneRunner()`), the hourly `tasks:overdue --quiet` command with `WithoutOverlapping()`, workflow recovery every five minutes, and nightly pruning.',
        laravel: ['schedule.Schedule', 'DailyAt', 'OnOneRunner', 'WithoutOverlapping'],
        inertia: [],
        docs: [goDoc('Scheduling', 'scheduling')],
        refs: [
            {
                path: 'commands/schedule.go',
                anchor: 'func Schedule(_ context.Context, s *schedule.Schedule) {',
                note: 'Declarative cron schedule for Shipyard.',
            },
        ],
    },
    {
        id: 'bg.commands',
        title: 'Interactive console commands',
        area: 'Backend deep dive',
        summary:
            'Custom Artisan-style commands (`tasks:overdue`, `users:promote`, `api-tokens:issue`, `inspire`) support typed flags, interactive prompts (`c.Ask`, `c.Confirm`, `console.SuggestFunc`), and formatted tables/notes.',
        laravel: ['console.Console', 'c.Ask / c.Confirm', 'console.SuggestFunc'],
        inertia: [],
        docs: [goDoc('Console commands', 'console')],
        refs: [
            {
                path: 'commands/users_promote.go',
                anchor: 'func (*PromoteUser) Run(ctx context.Context, c *console.Console) error {',
                note: 'Interactive user promotion with autocomplete suggestions and confirmation.',
            },
            {
                path: 'commands/tasks_overdue.go',
                anchor: 'func (o *OverdueTasks) Run(ctx context.Context, c *console.Console) error {',
                note: 'Lists overdue tasks in a formatted terminal table.',
            },
        ],
    },
    {
        id: 'bg.mail',
        title: 'Typed Mailables & browser mail previews',
        area: 'Backend deep dive',
        summary:
            'Mailables in `mails/mails.go` build styled HTML + text emails with `mail.Message`. In development (and for admins), `/mail-preview/{name}` renders any mailable directly in the browser with `mail.Render`.',
        laravel: ['mail.Message', 'mail.Render'],
        inertia: [],
        docs: [goDoc('Mail', 'mail')],
        refs: [
            {
                path: 'mails/mails.go',
                anchor: 'type Welcome struct {',
                lines: 35,
                note: 'Typed Mailable structs returning mail.Message.',
            },
        ],
    },
    {
        id: 'bg.tracing',
        title: 'OpenTelemetry spans & Server-Timing header',
        area: 'Backend deep dive',
        summary:
            'Report queries wrap execution in `tracing.Start(ctx, …)` spans, and `middleware.ServerTiming` emits a standard `Server-Timing: app;dur=…` HTTP header visible right in browser DevTools.',
        laravel: ['tracing.Start', 'middleware.ServerTiming'],
        inertia: [],
        docs: [goDoc('Tracing', 'tracing')],
        refs: [
            {
                path: 'middleware/middleware.go',
                anchor: 'func ServerTiming(r *web.Request, next web.Next) *web.Response {',
                note: 'Measures total request duration and writes the Server-Timing header.',
            },
        ],
    },
    {
        id: 'tasks.scanner',
        title: 'Swappable service container & file scanner',
        area: 'Backend deep dive',
        summary:
            '`services/services.go` defines a `FileScanner` interface backed by `SignatureScanner` (detecting EICAR test signatures) and attaches app services to context via `services.New` / `services.From(ctx)`.',
        laravel: ['services.New', 'services.From(ctx)', 'FileScanner interface'],
        inertia: [],
        docs: [goDoc('Architecture', 'lifecycle')],
        refs: [
            {
                path: 'services/services.go',
                anchor: 'type FileScanner interface {',
                lines: 40,
                note: 'App service registry built once at startup.',
            },
        ],
    },
    {
        id: 'app.ssr',
        title: 'Server-side rendering (SSR) & <WhenMounted>',
        area: 'Navigation & UI',
        summary:
            'Shipyard builds both client and SSR bundles (`npm run build:ssr`, `INERTIA_SSR=true`). Browser-only widgets like the WebGPU Welcome terrain and Echo presence viewers wrap cleanly in `<WhenMounted>` or `useEffect` so SSR stays deterministic.',
        laravel: ['INERTIA_SSR=true', 'resources/views/app.html'],
        inertia: ['SSR', '<WhenMounted>'],
        docs: [inertiaDoc('Server-side rendering', 'server-side-rendering')],
        refs: [
            {
                path: 'resources/views/app.html',
                anchor: '<script>',
                lines: 18,
                note: 'Anti-FOUC dark theme script executed before first paint.',
            },
            {
                path: 'resources/js/pages/Welcome.tsx',
                anchor: 'export default function Welcome(',
                lines: 35,
                note: 'Hydrates seamlessly over SSR HTML and boots the WebGPU backdrop on the client.',
            },
        ],
    },
    {
        id: 'app.stability',
        title: 'Layout stability & View Transitions',
        area: 'Navigation & UI',
        summary:
            '`resources/css/app.css` self-hosts Instrument Sans, reserves scrollbar gutter (`scrollbar-gutter: stable`), disables scroll-anchoring jumps (`overflow-anchor: none`), and styles subtle View Transitions so pages never jitter.',
        laravel: [],
        inertia: ['View transitions', 'Persistent layouts'],
        docs: [inertiaDoc('View transitions', 'view-transitions')],
        refs: [
            {
                path: 'resources/css/app.css',
                anchor: '@layer base {',
                lines: 30,
                note: 'Scrollbar stability, overflow-anchor, and crisp dark/light tokens.',
            },
        ],
    },
];

export const topicById = new Map(topics.map((t) => [t.id, t]));

export const featureMatrix: FeatureRow[] = [
    // Laravel for Go
    {
        category: 'Routing & HTTP',
        feature: 'Routing, groups & prefixes',
        side: 'Laravel',
        how: 'Declarative public, guest, verified-auth, admin, and `/api` route groups in `routes/web.go` and `routes/api.go`.',
        topics: ['app.bootstrap', 'public.about'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'route.Inertia & PermanentRedirect',
        side: 'Laravel',
        how: 'Direct `/about` Inertia route with HTTP cache headers and 301 `/docs` → `/learn` redirect.',
        topics: ['public.about'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Resource handlers & sub-resources',
        side: 'Laravel',
        how: 'Lean CRUD handler packages (`projects`, `tasks`) plus focused sub-resources (`projectarchives`, `taskcompletions`, `taskcopies`, `taskreviews`).',
        topics: ['projects.archive', 'tasks.complete', 'tasks.copy'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Middleware (built-in & custom)',
        side: 'Laravel',
        how: 'Auth, verified email, throttle, cache headers, plus custom `RememberActor`, `EnsureAdmin`, and `ServerTiming`.',
        topics: ['events.actor', 'admin.users', 'bg.tracing'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Rate limiting',
        side: 'Laravel',
        how: 'Route middleware (`ThrottlePerMinute`) on API/uploads/exports and manual `rate.Check/Hit/Clear` lockout on login.',
        topics: ['auth.login', 'errors.throttle'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Custom HTTP errors & web.Responder',
        side: 'Laravel',
        how: '423 `ProjectArchivedError`, 429 `TooManyAttempts` with countdown, and custom `renderError` hook.',
        topics: ['errors.archived', 'errors.throttle'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Server-Sent Events & Streamed JSON',
        side: 'Laravel',
        how: 'Live CSV export progress over `web.StreamEvents` (SSE) and constant-memory `web.JSONStream[models.Task]`.',
        topics: ['projects.export'],
    },
    {
        category: 'Routing & HTTP',
        feature: 'Head metadata',
        side: 'Laravel',
        how: 'Global `head.Config`, per-page `head.Merge`, and `head.ErrorPage` driving `<title>` and meta tags.',
        topics: ['public.head'],
    },
    {
        category: 'Validation & Input',
        feature: 'Typed request validation & transforms',
        side: 'Laravel',
        how: '`r.Validate[T]` with `validation.For`, pointer-to-field rules, `transform:"lowercase"`, `model.Unique[T]()`, `model.Exists[T]()`, `rule.TodayOrAfter`, `rule.When`.',
        topics: ['auth.register', 'projects.new-task', 'tasks.review'],
    },
    {
        category: 'Validation & Input',
        feature: 'Query structs (r.Query[T])',
        side: 'Laravel',
        how: 'Typed query decoding on `/tasks`, `/search`, `/projects`, and `/admin/users`.',
        topics: ['tasks.index', 'search.index', 'admin.users'],
    },
    {
        category: 'Validation & Input',
        feature: 'Sometimes[T] partial PATCH updates',
        side: 'Laravel',
        how: '`UpdateTaskForm` models omitted vs null vs updated fields cleanly on `PATCH /tasks/{task}`.',
        topics: ['tasks.edit'],
    },
    {
        category: 'Validation & Input',
        feature: 'Error bags (r.ValidateIn)',
        side: 'Laravel',
        how: 'Isolated validation bags for multi-form pages (`profile`, `password`, `sessions`, `delete`, `invite`, `task`, `checklist`, `attachment`, `comment`, `review`).',
        topics: ['profile.update', 'projects.members', 'tasks.checklist'],
    },
    {
        category: 'Validation & Input',
        feature: 'Nested slices & custom rules',
        side: 'Laravel',
        how: 'Checklist items are structs with their own `Rules`, checked for every element; custom `rules.AttachmentFile` sniffs real upload bytes.',
        topics: ['tasks.checklist', 'tasks.attachments'],
    },
    {
        category: 'Auth & Security',
        feature: 'Session guard, resets & email verification',
        side: 'Laravel',
        how: 'Full register, login, forgot/reset password, signed email verification, and signing out other devices via `auth.UpdatePassword`.',
        topics: ['auth.login', 'auth.register', 'auth.password', 'auth.verify', 'profile.security'],
    },
    {
        category: 'Auth & Security',
        feature: 'Custom Bearer API guard',
        side: 'Laravel',
        how: 'Stateless SHA-256 API tokens via `auth.Via(support.AuthenticateBearer)` powering `/api/me` and `/api/tasks`.',
        topics: ['profile.api'],
    },
    {
        category: 'Auth & Security',
        feature: 'Typed Policies (auth.Ability)',
        side: 'Laravel',
        how: 'Role-based project, task, and comment abilities returning `auth.DenyAsNotFound()` (404) for tenant isolation.',
        topics: ['projects.policy'],
    },
    {
        category: 'Database & Models',
        feature: 'Models, hooks, scopes & route keys',
        side: 'Laravel',
        how: 'Plain Go structs with `Creating` hooks, `RouteKeyName()` slug binding, and reusable query scopes.',
        topics: ['projects.index', 'data.schema'],
    },
    {
        category: 'Database & Models',
        feature: 'Relationships & eager counts',
        side: 'Laravel',
        how: '`belongs_to`, `has_many`, `belongs_to_many` with join row, `morph_to` activities, and `.WithCount(...)`.',
        topics: ['projects.index', 'projects.members', 'dashboard.activity'],
    },
    {
        category: 'Database & Models',
        feature: 'Encrypted & JSON columns',
        side: 'Laravel',
        how: '`crypt.Encrypted[string]` webhook secrets and `db.JSON[Preferences]` user preferences.',
        topics: ['projects.edit', 'layout.learning'],
    },
    {
        category: 'Database & Models',
        feature: 'FirstOrCreate, Replicate, LockForUpdate & Increment',
        side: 'Laravel',
        how: 'Idempotent comment likes with row locks and transactional task duplication.',
        topics: ['tasks.comments', 'tasks.copy'],
    },
    {
        category: 'Database & Models',
        feature: 'CTEs, Window functions, Unions & Upserts',
        side: 'Laravel',
        how: 'Parameterized `db.Select[T]` running recursive CTEs, `RANK()`, running-total windows, `UNION ALL`, and nightly snapshot upserts.',
        topics: [
            'reports.throughput',
            'reports.cte',
            'reports.leaderboard',
            'reports.attention',
            'reports.activity',
            'reports.trend',
        ],
    },
    {
        category: 'Database & Models',
        feature: 'Pagination (offset & cursor)',
        side: 'Laravel',
        how: 'Offset pagination with `.WithQueryString().OnEachSide(1)` on Tasks/Users and cursor pagination on Inbox.',
        topics: ['tasks.index', 'admin.users', 'inbox.scroll'],
    },
    {
        category: 'Events & Real-Time',
        feature: 'Model events & sync/queued listeners',
        side: 'Laravel',
        how: '`model.Created/Updated/Deleted` listeners record activity, bust caches, broadcast changes, and queue notifications.',
        topics: ['events.flow', 'events.actor'],
    },
    {
        category: 'Events & Real-Time',
        feature: 'Broadcasting, Reverb & presence channels',
        side: 'Laravel',
        how: 'Private project/task/user channels plus presence viewers channel authorized in `routes/channels.go`.',
        topics: ['projects.presence', 'events.client', 'layout.unread'],
    },
    {
        category: 'Events & Real-Time',
        feature: 'Live props & BroadcastProps()',
        side: 'Laravel',
        how: '`.LiveOn()`, `.Throttle()`, and push-payload `BroadcastProps()` updating browsers automatically.',
        topics: ['projects.stats', 'projects.tasks', 'projects.activity'],
    },
    {
        category: 'Queues & Workflows',
        feature: 'Queued jobs, chains, batches, debounce & middleware',
        side: 'Laravel',
        how: 'Export chain with overlap lock, debounced stats refresh, due-reminder batch, and rate-limited HMAC webhooks with `Failed` hook.',
        topics: ['projects.export', 'projects.stats', 'bg.batch', 'tasks.complete'],
    },
    {
        category: 'Queues & Workflows',
        feature: 'Durable workflows (run.Go, Sleep, Inbox, ResumeURL)',
        side: 'Laravel',
        how: '`OnboardUser` (48h durable sleep) and `ReviewTask` (parallel checks + 3-day human approval inbox + signed email links).',
        topics: ['tasks.review', 'auth.register'],
    },
    {
        category: 'Queues & Workflows',
        feature: 'Scheduler & interactive console commands',
        side: 'Laravel',
        how: 'Named daily jobs and hourly commands, plus `tasks:overdue`, `users:promote`, and `api-tokens:issue` commands.',
        topics: ['bg.schedule', 'bg.commands'],
    },
    {
        category: 'Mail, Notifications & Storage',
        feature: 'Mailables, previews & custom Notification channel',
        side: 'Laravel',
        how: 'Typed Mailables with `/mail-preview/*` plus a custom `notification.NewChannel` backing the live Inbox.',
        topics: ['bg.mail', 'inbox.channel'],
    },
    {
        category: 'Mail, Notifications & Storage',
        feature: 'Cache, Storage & Search',
        side: 'Laravel',
        how: '`cache.Flexible` KPIs, scanned disk uploads (`storage.From`), and `search.Query[models.Task]` full-text search.',
        topics: ['dashboard.stats', 'tasks.attachments', 'search.index'],
    },
    {
        category: 'Platform & Testing',
        feature: 'Feature flags, Service container & Tracing',
        side: 'Laravel',
        how: 'Global & per-user feature flags, swappable `FileScanner` service, OpenTelemetry spans, and `Server-Timing` header.',
        topics: ['admin.features', 'layout.banner', 'tasks.scanner', 'bg.tracing'],
    },
    {
        category: 'Platform & Testing',
        feature: 'HTTP feature tests & subsystem fakes',
        side: 'Laravel',
        how: '`laraveltest.Client` (via `tests.New(t)`), `AssertInertia`, `AssertInvalidIn`, plus `mailtest`, `notificationtest`, `workflowtest` and `httpclienttest` fakes.',
        topics: ['data.tests'],
    },

    // Inertia v3
    {
        category: 'Pages & Props',
        feature: 'Persistent layouts & shared data',
        side: 'Inertia',
        how: 'Global `layout` resolver keeps `AppLayout` and WebSocket channels mounted across visits with reactive `auth`, `features`, and `recent_projects`.',
        topics: ['layout.nav', 'layout.shared'],
    },
    {
        category: 'Pages & Props',
        feature: 'Deferred props & groups (<Deferred>)',
        side: 'Inertia',
        how: 'Dashboard activity/insights, project stats/activity, and all 6 Reports panels stream in asynchronously with skeletons.',
        topics: ['dashboard.activity', 'dashboard.insights', 'projects.stats', 'reports.throughput'],
    },
    {
        category: 'Pages & Props',
        feature: '<WhenVisible> & Once props',
        side: 'Inertia',
        how: 'Project activity loads only when its timeline scrolls into view (`inertia.Optional` + `<WhenVisible>`); dashboard tips are a Once prop the client keeps for 24 hours.',
        topics: ['projects.activity', 'dashboard.tips'],
    },
    {
        category: 'Pages & Props',
        feature: '<InfiniteScroll> & Merge props',
        side: 'Inertia',
        how: 'Cursor-paginated Inbox infinite scroll and conditional-prepend comment history.',
        topics: ['inbox.scroll', 'tasks.comments'],
    },
    {
        category: 'Pages & Props',
        feature: 'Polling (usePoll)',
        side: 'Inertia',
        how: 'The dashboard’s queue pulse refreshes every 5 seconds with `usePoll(5000, { only: ["pulse"] })`, which slows down in background tabs.',
        topics: ['dashboard.pulse'],
    },
    {
        category: 'Forms & Mutations',
        feature: '<Form>, useForm & Error bags',
        side: 'Inertia',
        how: 'Declarative `<Form>` across auth, projects, profile, and reviews; `useForm` with upload progress for attachments.',
        topics: ['auth.login', 'profile.update', 'tasks.attachments'],
    },
    {
        category: 'Forms & Mutations',
        feature: 'Optimistic updates',
        side: 'Inertia',
        how: 'Instant Kanban drag-and-drop, task checkboxes, comment likes, checklist toggles, inbox reads, and learning mode switches.',
        topics: ['projects.board', 'layout.learning', 'inbox.read', 'tasks.checklist'],
    },
    {
        category: 'Forms & Mutations',
        feature: 'Flash toasts & networkError recovery',
        side: 'Inertia',
        how: 'Sonner toasts driven by server flash props plus graceful offline toast handling in `app.tsx`.',
        topics: ['layout.flash'],
    },
    {
        category: 'Navigation & Performance',
        feature: 'Prefetching, cache tags & cache invalidation',
        side: 'Inertia',
        how: 'Global hover prefetching, `cacheTags="projects"`, and automatic `router.flushAll()` on mutations.',
        topics: ['layout.nav', 'projects.index'],
    },
    {
        category: 'Navigation & Performance',
        feature: 'useHttp, View Transitions & SSR',
        side: 'Inertia',
        how: 'Dynamic project-member picker via `useHttp`, CSS View Transitions, and full SSR bundle support (`build:ssr`).',
        topics: ['tasks.index', 'app.ssr', 'app.stability'],
    },
];
