export interface CodeRef {
    file: string;
    start: number;
    end: number;
    label: string;
}

export interface Lesson {
    id: string;
    title: string;
    category: string;
    summary: string;
    concepts: string[];
    refs: CodeRef[];
}

export const LESSONS: Record<string, Lesson> = {
    'dashboard-cache': {
        id: 'dashboard-cache',
        title: 'Stale-While-Revalidate Cache & Concurrent Queries',
        category: 'Cache & Concurrency',
        summary:
            'Dashboard KPIs are cached with cache.Flexible (1m fresh / 10m stale) and computed across four parallel database counts using task.Run inside a custom OpenTelemetry span.',
        concepts: ['cache.Flexible', 'task.Run', 'tracing.Start', 'inertia.Defer'],
        refs: [
            {
                file: 'handlers/dashboard/dashboard.go',
                start: 63,
                end: 118,
                label: 'Dashboard handler & cache.Flexible',
            },
            { file: 'handlers/dashboard/dashboard.go', start: 137, end: 190, label: 'Concurrent counts with task.Run' },
        ],
    },
    'dashboard-insights': {
        id: 'dashboard-insights',
        title: 'Feature-Gated Deferred & Rescued Props',
        category: 'Feature Flags & Inertia',
        summary:
            'Insights are gated by features.DashboardInsights, loaded in a separate deferred Inertia group ("insights"), and chained with .Rescue() so a slow/failing analytics query never breaks the page.',
        concepts: ['feature.For(user).Active', 'inertia.Defer(..., "insights").Rescue()', 'inertia.Once'],
        refs: [
            {
                file: 'handlers/dashboard/dashboard.go',
                start: 120,
                end: 135,
                label: 'Deferred & rescued insights prop',
            },
            { file: 'features/features.go', start: 1, end: 29, label: 'Feature flag definitions' },
        ],
    },
    'project-live': {
        id: 'project-live',
        title: 'Live Props, BroadcastProps & Reverb Presence',
        category: 'Real-Time & Inertia v3',
        summary:
            'Project details, members, tasks, and stats subscribe to private Reverb channels via .LiveOn(...). ProjectStatsRefreshed implements BroadcastProps() to push new stats directly into browsers without triggering an HTTP reload.',
        concepts: ['.LiveOn()', '.Throttle()', 'BroadcastProps()', 'useEchoPresence', 'broadcast.ToOthers'],
        refs: [
            { file: 'handlers/projects/projects.go', start: 185, end: 235, label: 'Project live & deferred props' },
            { file: 'events/events.go', start: 96, end: 115, label: 'ProjectStatsRefreshed with BroadcastProps' },
            { file: 'routes/channels.go', start: 15, end: 95, label: 'Private & presence channel authorization' },
        ],
    },
    'project-exports': {
        id: 'project-exports',
        title: 'Queued Job Chains, SSE Progress & Streamed JSON',
        category: 'Queues & Streaming',
        summary:
            'CSV exports run as a queued chain (WriteExport -> EmailExport with Catch) protected by a cache-lock job middleware while GET /export streams progress over Server-Sent Events. Instant JSON downloads stream directly from a database cursor.',
        concepts: ['queue.NewChain', 'withoutOverlapping', 'web.StreamEvents', 'web.JSONStream'],
        refs: [
            {
                file: 'handlers/projectexports/projectexports.go',
                start: 18,
                end: 105,
                label: 'Chain dispatch & SSE stream',
            },
            { file: 'jobs/exports.go', start: 35, end: 145, label: 'WriteExport & EmailExport jobs' },
            {
                file: 'handlers/projecttasks/projecttasks.go',
                start: 47,
                end: 66,
                label: 'Cursor-streamed JSON download',
            },
        ],
    },
    'project-policies': {
        id: 'project-policies',
        title: 'Policies, 404 Tenant Hiding & 423 Locked Errors',
        category: 'Authorization & Errors',
        summary:
            'Project policies return auth.DenyAsNotFound() for non-members so private slugs are never leaked, auth.Deny(...) for viewers, and a custom web.Responder error renders an Inertia 423 Locked page when mutating an archived project.',
        concepts: ['auth.Ability[models.User]', 'auth.DenyAsNotFound', 'web.Responder', '423 Locked'],
        refs: [
            { file: 'models/project.go', start: 132, end: 185, label: 'Project authorization policies' },
            { file: 'support/errors.go', start: 1, end: 40, label: 'ProjectArchivedError custom web.Responder' },
        ],
    },
    'kanban-flag': {
        id: 'kanban-flag',
        title: 'Route-Level Feature Flag Middleware',
        category: 'Feature Flags',
        summary:
            'The Kanban board route is guarded by middleware.RequireFeature(features.KanbanBoard).Otherwise(...) which falls back cleanly with a session status flash when disabled for the user.',
        concepts: ['middleware.RequireFeature', 'lottery.Odds(1, 2)', 'feature.Define'],
        refs: [
            { file: 'routes/web.go', start: 130, end: 140, label: 'Kanban route with RequireFeature' },
            { file: 'features/features.go', start: 12, end: 15, label: 'KanbanBoard 50/50 lottery flag' },
        ],
    },
    'task-patch': {
        id: 'task-patch',
        title: 'Partial PATCH with Sometimes[T], Replicate & useHttp',
        category: 'Validation & Models',
        summary:
            'Task edits use validation.Sometimes[T] so omitted JSON keys stay untouched while explicit nulls clear fields. Duplicating uses model.Replicate inside a transaction, and the assignee picker fetches members with Inertia useHttp.',
        concepts: ['validation.Sometimes[T]', 'model.Replicate', 'useHttp', 'db.Transaction'],
        refs: [
            { file: 'handlers/tasks/tasks.go', start: 42, end: 68, label: 'UpdateTaskForm with Sometimes[T]' },
            { file: 'actions/tasks.go', start: 78, end: 112, label: 'DuplicateTask with model.Replicate' },
            {
                file: 'handlers/projectmembers/projectmembers.go',
                start: 38,
                end: 67,
                label: 'Assignable members JSON endpoint',
            },
        ],
    },
    'task-checklist': {
        id: 'task-checklist',
        title: 'Nested Slice Validation & Atomic Replacement',
        category: 'Validation',
        summary:
            'Checklists validate a typed slice of structs ([]ChecklistItemForm), surfacing dot-indexed errors like items.0.title, and replace all checklist items atomically in one transaction.',
        concepts: ['[]ChecklistItemForm', 'validation.For', 'db.Transaction'],
        refs: [
            {
                file: 'handlers/taskchecklists/taskchecklists.go',
                start: 16,
                end: 76,
                label: 'Nested checklist validation & handler',
            },
            { file: 'actions/tasks.go', start: 114, end: 145, label: 'ReplaceChecklist transaction & broadcast' },
        ],
    },
    'task-review': {
        id: 'task-review',
        title: 'Durable Multi-Reviewer Workflow',
        category: 'Workflows',
        summary:
            'Moving a task to Review starts ReviewTask with workflow.ClaimToken + StartOnce. It runs parallel run.Go steps, optionally waits on a signed webhook callback URL, sends 3-day signed ResumeURL approval links, and collects deduplicated votes via run.Inbox.',
        concepts: ['workflow.StartOnce', 'run.Go', 'workflow.WebhookURL', 'workflow.ResumeURL', 'run.Inbox'],
        refs: [
            {
                file: 'workflows/review_task.go',
                start: 49,
                end: 185,
                label: 'ReviewTask parallel steps & reviewer links',
            },
            { file: 'workflows/review_task.go', start: 186, end: 266, label: 'Multi-reviewer inbox loop & completion' },
            {
                file: 'handlers/taskapprovals/taskapprovals.go',
                start: 1,
                end: 42,
                label: 'Signed approval link handler',
            },
        ],
    },
    'task-attachments': {
        id: 'task-attachments',
        title: 'Custom Validation Rule, Swappable FileScanner & Background Cleanup',
        category: 'Storage & Services',
        summary:
            'Uploads run through the custom rules.AttachmentFile validator and a swappable services.FileScanner (SignatureScanner rejects EICAR test signatures). Deletions remove the DB row immediately and unlink storage files via r.Background.',
        concepts: ['rules.AttachmentFile', 'services.FileScanner', 'web.DiskDownload', 'r.Background'],
        refs: [
            {
                file: 'handlers/taskattachments/taskattachments.go',
                start: 30,
                end: 138,
                label: 'Upload, scan, download & background delete',
            },
            { file: 'rules/attachment_file.go', start: 31, end: 68, label: 'Custom AttachmentFile rule' },
            { file: 'services/services.go', start: 15, end: 36, label: 'FileScanner interface & SignatureScanner' },
        ],
    },
    'task-comments': {
        id: 'task-comments',
        title: 'Prepend Merge Props, Live Append & Row-Locked Likes',
        category: 'Inertia v3 & Concurrency',
        summary:
            'Older comments prepend cleanly via inertia.Merge(...).Prepend().MatchOn("id"), new comments arrive over Echo, and likes use db.TransactionWithAttempts + LockForUpdate + model.FirstOrCreate + model.Increment.',
        concepts: ['inertia.Merge().Prepend().MatchOn()', 'LockForUpdate', 'model.FirstOrCreate', 'model.Increment'],
        refs: [
            { file: 'handlers/tasks/tasks.go', start: 186, end: 215, label: 'Merge comments & live likes props' },
            {
                file: 'handlers/commentlikes/commentlikes.go',
                start: 16,
                end: 72,
                label: 'Idempotent row-locked comment likes',
            },
        ],
    },
    'reports-sql': {
        id: 'reports-sql',
        title: 'CTEs, Window Functions, UNION ALL & Deferred Groups',
        category: 'SQL & Reporting',
        summary:
            'The Reports page streams six parameterized SQL queries across two parallel deferred Inertia groups ("charts" and "lists"): 14-day running totals with SUM() OVER, recursive calendar CTEs, RANK() OVER leaderboards, and UNION ALL attention queues.',
        concepts: ['db.Select', 'WITH RECURSIVE', 'SUM() OVER', 'RANK() OVER', 'UNION ALL', 'inertia.Defer'],
        refs: [
            { file: 'reports/reports.go', start: 84, end: 215, label: 'Throughput window fn, trend & recursive CTE' },
            {
                file: 'reports/reports.go',
                start: 217,
                end: 315,
                label: 'RANK() leaderboard, UNION ALL & latest activity',
            },
            { file: 'handlers/reports/reports.go', start: 1, end: 42, label: 'Grouped deferred report props' },
        ],
    },
    'notifications-scroll': {
        id: 'notifications-scroll',
        title: 'Custom Notification Channel & Cursor Infinite Scroll',
        category: 'Notifications & Pagination',
        summary:
            'Shipyard registers a custom "inbox" channel via notification.NewChannel that writes inbox_items and broadcasts InboxUpdated to the user private channel. The inbox page renders via inertia.Scroll + CursorPaginate.',
        concepts: ['notification.NewChannel', 'inertia.Scroll', 'CursorPaginate', 'events.InboxUpdated'],
        refs: [
            { file: 'notifications/inbox.go', start: 1, end: 46, label: 'Custom Inbox notification channel' },
            {
                file: 'handlers/notifications/notifications.go',
                start: 1,
                end: 31,
                label: 'Cursor-paginated infinite scroll handler',
            },
        ],
    },
    'profile-security': {
        id: 'profile-security',
        title: 'Password Rehash Logout, Bearer Guard & Encrypted Secrets',
        category: 'Auth & Security',
        summary:
            'Calling auth.UpdatePassword rehashes with a fresh bcrypt salt to invalidate all other sessions. Personal API tokens store only SHA-256 hashes and authenticate via stateless auth.Via(support.AuthenticateBearer).',
        concepts: ['auth.UpdatePassword', 'auth.Via', 'inertia.Flash', 'SHA-256 tokens'],
        refs: [
            {
                file: 'handlers/othersessions/othersessions.go',
                start: 1,
                end: 35,
                label: 'Logout other sessions via UpdatePassword',
            },
            { file: 'support/apitoken.go', start: 1, end: 58, label: 'SHA-256 token issuance & auth.Via guard' },
            { file: 'routes/api.go', start: 1, end: 25, label: 'Rate-limited bearer API routes' },
        ],
    },
    'admin-features': {
        id: 'admin-features',
        title: 'Admin Guard (404) & Scoped Feature Flags',
        category: 'Admin & Feature Flags',
        summary:
            'Admin routes return 404 (not 403) to non-admins via appmw.EnsureAdmin. Flags can be toggled for the current admin (feature.For(user)) or globally across all users (feature.ForEveryone()).',
        concepts: ['appmw.EnsureAdmin', 'feature.For(user)', 'feature.ForEveryone()', 'feature.Global'],
        refs: [
            { file: 'middleware/middleware.go', start: 23, end: 30, label: 'EnsureAdmin returning 404' },
            {
                file: 'handlers/adminfeatures/adminfeatures.go',
                start: 54,
                end: 112,
                label: 'Toggling per-user & global flags',
            },
        ],
    },
};
