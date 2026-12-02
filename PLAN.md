# Plan — Shipyard (Laravel for Go + Inertia v3)

Goal: build **Shipyard**, a full-stack real-time team task tracker and interactive guided tour of **Laravel for Go (`go.laravel.com@v0.1.0`) + Inertia v3**, with a completely fresh React + TypeScript + Tailwind v4 frontend built from scratch.

## Milestones

1. **Foundation & Database**
   - [x] Switch database driver to SQLite (`go.laravel.com/db/sqlite`, `DATABASE_URL=sqlite:storage/database.sqlite`) for zero-config local dev & Docker parity
   - [x] Forward-only migrations for framework tables (`sessions`, `cache`, `cache_locks`, `jobs`, `job_batches`, `failed_jobs`, `features`, workflow tables) and Shipyard domain tables (`users`, `projects`, `project_user`, `tasks`, `checklist_items`, `comments`, `comment_likes`, `attachments`, `activities`, `inbox_items`, `project_snapshots`)
   - [x] Models, typed relationships (`belongs_to`, `has_many`, `has_one` `of_many=latest`, `belongs_to_many` with `model:"join"`, `morph_many`/`morph_to`), hooks (`Creating`), authorization policies (`auth.Ability[models.User]`), factories, and rich demo seeder (`test@example.com`, `abigail@example.com`, `james@example.com`, password `password`)

2. **Auth, Account & API**
   - [x] Session auth: register, login (per-email+IP rate limit), logout (`inertia.ClearHistory`), email verification (signed links + resend throttle), password reset broker
   - [x] Account management: profile & avatar upload, password change, other-sessions logout via `auth.UpdatePassword`, preferences partial update (`PATCH /preferences`)
   - [x] Personal API tokens (`shp_` + SHA-256 hash) with stateless bearer guard `auth.Via(...)` and rate-limited `/api/version`, `/api/me`, `/api/tasks`, `/api/tasks/{task}/completion`

3. **Projects & Tasks Core**
   - [ ] Projects CRUD, archive/unarchive (`423 Locked` custom `web.Responder` error page), members management, `ProjectStats` cache, recent projects in session
   - [ ] Tasks CRUD, partial PATCH (`validation.Sometimes[T]`), completion toggle, task duplication (`model.Replicate`), nested checklist validation (`PUT /tasks/{task}/checklist`)
   - [ ] Attachments with custom validation rule (`AttachmentFile`) and swappable `FileScanner` service (`SignatureScanner` / EICAR check) + authenticated private downloads
   - [ ] Comments with cursor/window pagination (`inertia.Merge(...).Prepend().MatchOn("id")`), idempotent likes with `model.FirstOrCreate` + `LockForUpdate` + `model.Increment`/`Decrement`, and feature-flagged Kanban board (`/projects/{project}/board`)

4. **Real-Time & Inertia v3**
   - [ ] Private & presence channels (`projects.{project}`, `tasks.{task}`, `projects.{project}.viewers`, `users.{user}`) with Reverb
   - [ ] Broadcast events (`TaskChanged`, `TaskDeleted`, `CommentPosted`, `CommentDeleted`, `CommentLikesChanged`, `ProjectChanged`, `ProjectStatsRefreshed` with `BroadcastProps()`, `InboxUpdated`)
   - [ ] Live props (`.Live(...)`, `.LiveOn(...)`, `.Throttle(...)`), deferred props (`.Rescue()`), optional props (`<WhenVisible>`), `inertia.Once`, `inertia.Scroll`, `inertia.Flash`, head metadata (`head.Config` + `head.Merge`), and SSR readiness

5. **Queues, Workflows, Streams, Reports, Search, Admin & Console**
   - [ ] Queued jobs, job middleware (`withoutOverlapping`, `webhookRateLimit`), debounced `RefreshProjectStats`, CSV export job chain (`WriteExport` -> `EmailExport`, `.Catch(ExportFailed)`), batch `SendDueReminders`, `SnapshotProjects`
   - [ ] HMAC-SHA256 webhook delivery (`DeliverWebhook`) with encrypted project webhook secret (`crypt.Encrypted`)
   - [ ] Durable workflows: `OnboardUser` (welcome email -> 2-day sleep -> conditional tips) and `ReviewTask` (optional external webhook checks via `workflow.WebhookURL`, parallel `run.Go` prep, multi-reviewer inbox via `run.Inbox`, 3-day signed approval links via `workflow.ResumeURL` + `workflow.Through`)
   - [ ] Streamed SSE export progress (`web.StreamEvents`) and streamed JSON task export (`web.JSONStream`)
   - [ ] SQL Reports (`/reports`) with raw CTEs, window functions (`SUM() OVER`, `RANK() OVER`), `UNION ALL`, and daily snapshots
   - [ ] Search (`/search` with `search.Query[models.Task]`), custom `inbox` notification channel (`notification.NewChannel`), Mailables + debug mail previews (`/mail-preview/welcome`, `/mail-preview/due-soon`)
   - [ ] Feature flags (`kanban_board`, `dashboard_insights`, `maintenance_banner`), admin pages (`/admin/features`, `/admin/users`), console commands (`api-tokens:issue`, `users:promote`, `tasks:overdue`, `inspire`), schedule, `cache.Flexible`, `r.Background`, and custom tracing spans (`tracing.Start`)

6. **Fresh Frontend & Interactive Go Learning Tour**
   - [ ] Clean, cohesive UI built completely from scratch with React 19 + TypeScript + Tailwind v4 + **shadcn/ui on Base UI (`@base-ui/react`)** + Inertia v3
   - [ ] **Learning Mode** toggle with interactive source-code badges pointing to real Go files and line numbers in this repo
   - [ ] `/learn` (verified `go.laravel.com@v0.1.0` feature matrix), `/compare` (Laravel PHP vs Laravel for Go), `/language` (Go basics for Laravel developers), and `/about`
   - [ ] Inertia v3 client features: `<Form>`, `useForm`, `useFormContext`, `useHttp` assignee picker, `usePrefetch` / `cacheTags` / `invalidateCacheTags`, optimistic updates, `useProp` / `replaceProp`, `appendToProp`, `<InfiniteScroll>`, `<WhenVisible>`, `<Deferred>`, scroll regions, persistent layout + layout props, `useEcho` / `useEchoPresence`

7. **Verification & Docs**
   - [ ] Comprehensive Go feature & unit tests (`go test ./...`) covering auth, policies, projects, tasks, checklists, attachments/scanner, comments/likes, exports, reports, jobs, workflows, notifications, API tokens, and admin
   - [ ] Frontend verification (`npm run types:check`, `npm run check`, `npm run build`, `npm run build:ssr`) and `go vet ./...`
   - [ ] Updated `README.md`, Dockerfile + `docker-compose.yml` for one-command Docker evaluation

## Left out (honest inventory for `go.laravel.com@v0.1.0`)

- **Precognition:** `go.laravel.com@v0.1.0` has no server-side Precognition support.
- **SQLite FTS5 & Vector search:** `db.FullText` / `WhereFullText` and `db.Vector` require PostgreSQL, MySQL, or MariaDB. With SQLite, `search.Query` (`SEARCH_ENGINE=database`) falls back to `LIKE` matching without full-text relevance ranking.
- **Fluent Query Builder CTEs:** `go.laravel.com/db` does not expose fluent `With` / `WithRecursive` builders on `db.Table`, so the workload CTE report uses parameterized raw SQL via `db.Select`.
- **Automatic Soft Deletes:** `schema.Blueprint.SoftDeletes()` creates the column, but `go.laravel.com/model` has no automatic soft-delete scoping or `WithTrashed`/`Restore`; Shipyard uses explicit `archived_at` timestamps on projects instead.
- **Built-in Cache Tags:** `go.laravel.com/cache` does not support cache tags (`cache.Tags`); Shipyard uses explicit cache keys (`dashboard:{id}:stats`, `projects:{id}:stats`).
- **Built-in API Token (Sanctum) & Database Notification Channel:** Not bundled in `go.laravel.com@v0.1.0`; Shipyard implements personal bearer tokens cleanly with `auth.Via(...)` + SHA-256 hashed tokens and implements an `inbox` notification channel with `notification.NewChannel(...)`.
- **Standalone `auth.LogoutOtherDevices`:** `go.laravel.com/auth` achieves this through `auth.UpdatePassword(r, currentPassword)`, which re-hashes the password and rotates the session password fingerprint to invalidate all other sessions.
- **External-service features:** Social login (OAuth), SMS (Telnyx), Slack, Redis, S3, Meilisearch/Typesense, and OTLP trace exporters are omitted from the default setup so Shipyard runs locally with zero external accounts or servers.
- **Unused framework APIs:** `context` once-values, read/write database replicas, `has_one_through` / `morph_to_many` relationships, `model.UpdateOrCreate`, optional route parameters, encrypted key rotation, inline CID mail images, HTTP client pools, custom storage/cache drivers, domain routes, `process` execution, and package development APIs have no natural use in Shipyard.
