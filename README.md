# Shipyard: a guided tour of Laravel for Go + Inertia v3

Shipyard is a real-time team task tracker built with **Laravel for Go (`go.laravel.com@v0.1.0`)**, **Inertia v3**, **React 19**, **Tailwind CSS v4**, and **shadcn/ui on Base UI (`@base-ui/react`)**.

Turn on **Learning Mode** in the sidebar to inspect which framework features each part of the UI uses and read the live Go source code with exact file and line numbers. Visit `/learn` for the verified feature matrix, `/compare` for Laravel PHP vs Laravel for Go, `/language` for a 27-lesson Go course, and `/tours` for guided reading of real features. See [`PLAN.md`](PLAN.md) for what was built and what was intentionally left out.

## Try it with Docker (no Go or Node needed)

```sh
docker compose up --build
```

Open http://localhost:8000 and log in with any demo account (password `password`):

- `test@example.com` (admin)
- `abigail@example.com`
- `james@example.com`

Compose starts five services sharing a SQLite volume:

| Service     | Runs                                           | Port  |
| ----------- | ---------------------------------------------- | ----- |
| `app`       | web server (migrates and seeds on first boot)  | 8000  |
| `queue`     | `shipyard queue:work`                          |       |
| `scheduler` | `shipyard schedule:work`                       |       |
| `reverb`    | `shipyard reverb:start` (WebSockets)           | 8080  |
| `ssr`       | `node bootstrap/ssr/app.js` (Inertia SSR)      | 13714 |

Reset the Docker database volume anytime with `docker compose down -v`.

## Installing and running locally

### 1. Prerequisites

- **Go 1.27+**
- **Node.js 22.18+** with npm
- Nothing else — Shipyard uses pure-Go SQLite (`go.laravel.com/db/sqlite`) and the built-in Reverb WebSocket server.

### 2. Install & seed

```sh
cp .env.example .env
npm install
go run . key:generate
go run . migrate:fresh --seed
```

### 3. Run

```sh
npm run dev
```

That starts five local processes together:

| Process    | Purpose                                              |
| ---------- | ---------------------------------------------------- |
| `server`   | HTTP server at http://localhost:8000                 |
| `queue`    | Queue worker (mail, webhooks, CSV exports, workflows)|
| `reverb`   | Local Pusher-compatible WebSocket server on `:8080`  |
| `schedule` | Task scheduler (`schedule:work`)                     |
| `vite`     | Vite Plus frontend dev server with HMR               |

## Highlights to try

- **Learning Mode:** Toggle **Learning Mode** at the bottom of the sidebar, then click any amber badge to open a live Go source drawer backed by `GET /learn/source`.
- **Real-time collaboration:** Open `/projects/website-relaunch` in a normal window as `test@example.com` and in a private window as `abigail@example.com`. Add, complete, or comment on tasks to watch live props, `BroadcastProps`, and presence avatars update automatically.
- **Durable workflows:** Move any task to **In review** to start `workflows.ReviewTask` (parallel `run.Go` steps, multi-reviewer `run.Inbox`, signed 3-day approval URLs, and optional external webhook checks).
- **Exports & streams:** Click **Export CSV** on a project to watch the `WriteExport -> EmailExport` job chain stream progress over Server-Sent Events (`web.StreamEvents`), or click **JSON** to stream tasks directly from a database cursor (`web.JSONStream`).
- **Debug mail previews:** Visit `/mail-preview/welcome` and `/mail-preview/due-soon` while signed in (`APP_DEBUG=true`).
- **Bearer token API:** Generate a personal `shp_` token in `/profile` (or run `go run . api-tokens:issue test@example.com`) and call `/api/me`, `/api/tasks`, or `POST /api/tasks/{task}/completion`.

## Learning Go

Open `/language` and work through the lessons. Each has an exercise in `learn/<lesson>/exercise.go`, with a failing test for you to fix:

```sh
go test -C learn ./slices                # Check one exercise
go test -C learn -race ./mutexes         # Concurrency lessons: also look for races
go test -C learn -tags=solution ./...    # Check every provided solution
```

`learn/` is its own Go module, so unfinished exercises never affect `go test ./...` in the app.

## Useful commands

```sh
go test ./...                        # Run all Go feature & workflow tests
go vet ./...                         # Static analysis
go run . route:list                  # Inspect registered routes
go run . schedule:list               # Inspect scheduled tasks
go run . tasks:overdue               # List overdue open tasks (exits 1 if any exist)
go run . api-tokens:issue <email>    # Issue a personal bearer API token
go run . users:promote <email>       # Promote a user to admin
go run . migrate:fresh --seed        # Reset SQLite and load demo workspace
npm run types:check && npm run check # TypeScript + Vite Plus lint/format check
npm run build:ssr                    # Build production client + SSR bundles
```
