# Learning overhaul plan: Go through Laravel for Go

Working file for the review and improvement of the learning pages (`/learn`, `/language`, `/compare`, `/tours`).
Update the checkboxes as work lands. If context is lost, start from **Status** at the bottom.

## Goal

The learner knows Laravel (PHP) well and some JavaScript. They want to **read and understand any Go code**, not drill
writing it. That covers:

- the syntax: recognise every construct on a line;
- the mental model: how Go thinks, what idiomatic Go is, why it isn't OOP;
- errors, concurrency, packages, imports and modules;
- how the runtime executes code, compared with PHP-FPM and the Node event loop.

They learn through this app's own Laravel for Go code. Ideas beyond the framework are taught as language lessons.

**Correctness comes first.** Every claim must match Go 1.27 (the installed toolchain) and `go.laravel.com v0.1.0` (the
installed framework). Where possible, a test or script checks it rather than prose alone.

---

## Phase 1: Correctness

### 1.1 Errors found so far

| Where | Wrong | Right |
|---|---|---|
| `resources/js/learn/lessons.ts:165` | statuses `todo, in_progress, in_review, done` | the status is `review` (`models.StatusReview`) |
| `resources/js/learn/registry.ts:892` | "Moving a task to `in_review`" | "to Review" (`review`) |
| `registry.ts:1170-1172` | `rule.CurrentPassword` | `auth.CurrentPassword` (a rule in package `auth`) |
| `registry.ts:1170-1172` | `auth.LogoutOtherDevices` (doesn't exist) | the app re-saves the password with `auth.UpdatePassword`, which destroys every other session |
| `registry.ts:486`, `lessons.ts:178` | `ArchivedProjects` scope | only `models.ActiveProjects` exists; check how the archived list is really built |
| `registry.ts:534` | `ArchiveProject` ability | abilities are `ViewProject`, `UpdateProject`, `ManageProject` (check `ReviewTask` and others) |
| `lessons.ts:164` | `features.DashboardInsights.ActiveFor(r, user)` | `feature.For(user).Active(r, features.DashboardInsights)` |
| `lessons.ts:91,104` | `db.Upsert`, `OnConflict("project_id","day")` | `db.Table("project_snapshots").Upsert(ctx, values, []string{"project_id","day"}, []string{"open_tasks","done_tasks"})` |
| `registry.ts:270,272,1569` | `rule.Unique`, `rule.Exists` | `model.Unique[models.User]()`, `model.Exists[models.User]()` |
| `registry.ts:845,847` | `inertia.Merge(...).Prepend()` | check `handlers/tasks/tasks.go:205-216`: the prop builder's `.Merge().MatchOn("id")` and `.Prepend()` |
| `registry.ts:42` | `inertia.Config` | `inertia.Middleware{...}` in `bootstrap/app.go` |
| `registry.ts:66` | `session.Get` | check `support/recent.go` |
| `registry.ts:1273,1737`, `scopes.ts:444`, `comparison.ts:471` | `webtest.Client` with `client.ActingAs` | the app uses `laraveltest.Client` (`tests.New(t)`); `ActingAs` is on `laraveltest.Client` |
| course `channels` model | "Receiving from a closed channel gives zero and false" | only after its buffered values have been received |
| course `maps` and `mutexes` failure | concurrent map writes always crash | the runtime detects it *sometimes* (`fatal error: concurrent map writes`); otherwise data is silently corrupted |
| `syntax.ts` range entry | lists slices, maps, strings, channels and integers | also functions: range-over-func iterators (Go 1.23) |
| `language.ts` compiler messages | paraphrased texts | replace with real Go 1.27 output, captured by compiling each case |

### 1.2 Still to review line by line

- [ ] `registry.ts` lines 1258-1812 (backend and frontend deep dives, feature matrix)
- [ ] `scopes.ts` (Learning hub scopes)
- [ ] `comparison.ts` (PHP vs Go): every Go snippet and every Laravel PHP claim
- [ ] `course/tours.ts` (code tours and their Q&A)
- [ ] `lessons.ts` (SQL lessons): compare each SQL and step with `reports/reports.go` and `handlers/dashboard`
- [ ] Every `CodeRef` note: does the referenced code really do what the note says?
- [ ] The prose of all 27 lessons, once more after the edits

### 1.3 Method

- Check each framework API against `$(go env GOMODCACHE)/go.laravel.com@v0.1.0` (source and `docs/*.md`) and the app's code.
- Check each Go claim against the Go 1.27 spec and release notes. Where it can run, put it in a test.
- Compile each compiler-message case and paste the real text.

---

## Phase 2: Missing language content

New lessons, each with a prediction example in `learn/<id>/predict_test.go` that `go test` checks:

| Part | New lesson | Covers |
|---|---|---|
| Reading Go | `syntax`: Read any line | A tour of every construct, how to read a signature in four looks, symbols read aloud |
| Reading Go | `modules`: Modules, imports and tools | `go.mod` and `go.sum` vs `composer.json` and `.lock`; module path vs import path vs package name; `internal/`; v2+ paths; `go get`, `go mod tidy`, workspaces, `toolchain`; `go build`, `run`, `test`, `vet`, `fmt` and `doc`; build tags; cross-compiling |
| **How Go runs** (new part) | `running`: From `go build` to a response | One static binary; startup order (package variables, then `init()`, then `main`); returning from `main` ends every goroutine; one goroutine per request; what is shared for the life of the process; PHP-FPM vs Node vs Go |
| How Go runs | `runtime`: The scheduler and where the event loop went | The scheduler's G, M and P (goroutines, OS threads, processors); `GOMAXPROCS`; preemption; blocking system calls; the network poller (you write blocking code and the runtime parks the goroutine); why goroutines are cheap (small stacks that grow) |
| How Go runs | `memory`: Stack, heap and the garbage collector | Escape analysis (`go build -gcflags=-m`); a concurrent garbage collector; `GOGC` and `GOMEMLIMIT`; what value semantics cost; why returning `&x` is fine in Go |
| Bigger tools | `iterators`: Range over functions | `iter.Seq` and `iter.Seq2`, `yield`, `slices.Collect`, `maps.Keys`, `slices.Sorted`; how to read iterator code |
| **Thinking in Go** (new part) | `idioms`: What idiomatic Go means | The Go proverbs in practice: clear over clever, useful zero values, accept interfaces and return structs, errors are values, share memory by communicating, a little copying over a little dependency; naming (no `Get` prefix, no stutter, short receiver names); doc comments; gofmt |
| Thinking in Go | `design`: Packages and APIs without classes | Packages organised by domain, not layer (no `utils`); `NewX` constructors; functional options; dependency injection without a container; where interfaces live; why there are no getters and setters |
| Thinking in Go | `readingcode`: Reading an unfamiliar Go codebase | Start at `go.mod` and `main`, then types first, then follow the calls; `go doc`, gopls and go-to-definition; reading the standard library |

The syntax decoder (`course/syntax.ts`) is expanded to cover the whole language: `var`/`const` blocks, `iota`,
imports (aliased, blank and dot), arrays vs slices, composite literals, `new(T)` and `new(expr)` (Go 1.26), conversions,
labels with `break`/`continue`, `goto`, `fallthrough`, function types, method values, named results, constraints such as
`~int | ~string` and `comparable`, type aliases, interface embedding, anonymous structs, raw strings and rune literals,
fmt verbs, `min`, `max` and `clear`, `init()`, `//go:build`, `//go:embed` and `//go:generate`, and range over a function.

---

## Phase 3: A better learning experience

Ideas taken from the laravel-rust learning pages and adapted, plus new ones.

### Per lesson
- [ ] **The question to ask while reading code**, shown at the top.
- [ ] **Next to what you know**: a PHP | JavaScript | Go table.
- [ ] **Picture it**: step-through diagrams (boxes for variables, memory, goroutines) for slices, pointers and copying, interfaces and typed nil, running and the scheduler, channels, and stack vs heap.
- [ ] **What will it do?**: 2–3 multiple-choice predictions. The code lives in `learn/<id>/quiz_test.go` as Go examples, so `go test` checks the output, and a script checks that each correct option equals that output.
- [ ] **Broken code**: the real compiler, vet or runtime message, what it means, and fixes with *when to use each*. The snippets live behind a `//go:build broken` tag, and a script checks that each still fails with the documented message.
- [ ] **Answer from memory**: recall questions that feed the existing Review practice tab.
- [ ] **Try it in the app**: one small change to Shipyard's code that uses the lesson.
- [ ] **AI tutor prompt** to copy, which asks the AI for a guiding question, not the answer.
- [ ] Exercises become **optional** ("Practice, optional"), because the goal is reading.

### Course-wide
- [ ] **Reader track** ★: about 16 lessons, enough to read this app's code. A filter on the course index, and a "Short on time?" note.
- [ ] **Read real code**: click any underlined piece of real app code to see what it is. Snippets: a handler (`projects.Edit`), a model with a policy, a form with rules (`UpdateTaskForm`), the review workflow, a job, a feature test, and `bootstrap/app.go`. A script checks that each snippet still matches the source.
- [ ] **Go in one minute** on the course index: the execution-model picture (PHP-FPM vs Node vs Go) and the six ideas that matter most.
- [ ] **Code drawer symbol chips**: detect `:=`, `<-`, `defer`, `go`, `.(T)`, `[T any]` and others in any snippet, with links to the syntax decoder entry.
- [ ] **Hub → lesson links**: each Learning hub topic lists the Go lessons it relies on, and each lesson lists hub topics that use it.

### Checks (one command)
- [ ] `scripts/check-learning.mjs`: every ref and anchor resolves; quiz answers match the example output; decoder snippets match the source; every lesson has `learn/<id>`; the lesson titles in `handlers/golessons` match `course/`; broken snippets still fail as documented.
- [ ] `go test -C learn ./...` and `go test -C learn -race -tags=solution ./...`
- [ ] `go test ./...` (including a feature test for each new `/language/{id}`), `npm run types:check`, `npm run check`, `npm run build`

---

## Order of work

1. Phase 1, all of it. Commit.
2. Phase 2 lessons, in this order: `running`, `runtime`, `modules`, `syntax`, `memory`, `iterators`, `idioms`, `design`, `readingcode`. Then the syntax decoder.
3. Phase 3: data model fields, then the components (Diagram, Quiz, Broken, Decoder), then filling them in lesson by lesson, then the course-wide items.
4. The port list below, so the laravel-rust agent can apply the same improvements.

## Ideas to port to laravel-rust

The handoff is in `LEARNING_IDEAS_FOR_RUST.md`, so the laravel-rust agent can work in parallel. Add new ideas there as
they come up.

## Status

- [x] Review of the Go course (27 lessons and predictions), the syntax decoder, `language.ts`, and part of `registry.ts`
- [x] Plan written (this file)
- [x] Approved by the user (2026-12-04)
- [x] Phase 1 done: every error in 1.1 fixed, plus more found while checking:
  - dashboard: the cache is fresh for 1 minute, not 2; there is no "due today" stat; counts are for tasks assigned to you; stats run in parallel with `task.Run`; task changes don't forget the cache
  - top 3 busiest projects, not 5
  - tasks index: filters are `q`, `status`, `priority` and `scope`; 12 per page; search plucks ids first
  - project activity is `inertia.Optional` with `<WhenVisible>`; the tasks prop has no `TaskDeleted`
  - comments use `.Merge().MatchOn("id")` and `.Prepend()`; checklist items use nested `Rules`, not `rule.Each`
  - schedule: 08:00 and 23:55 jobs `OnOneRunner`, hourly `tasks:overdue` `WithoutOverlapping`; poll every 5s
  - tests use `laraveltest.Client` with fakes `mailtest`, `notificationtest`, `workflowtest` and `httpclienttest` (no `queuetest`)
  - `Sometimes[T]` has `.Present`, not `.Set` (lesson and exercise renamed)
  - broken doc links (`observability` → `tracing`, `storage` → `filesystem`)
  - `resources/css` wasn't bundled for the code drawer
  - compiler messages replaced with real Go 1.27 output, plus runtime panics
  - code tours checked: accurate
- [x] `scripts/check-learning.mjs` (`npm run check:learning`): refs, anchors, drawer bundling, lesson packages and titles; quiz and decoder checks are ready for Phase 3
- [x] Phase 2, part 1: new lessons `syntax` and `modules` (Reading Go), and a new part **How Go runs** with `running`, `scheduler` (planned as `runtime`; renamed so it doesn't shadow the standard package) and `memory`. Each has a verified `learn/<id>` package.
- [x] Phase 3, per lesson, for all 32 lessons: a reading question, recall cards, hub links and the reader flag. 66 multiple-choice predictions in `learn/<id>/quiz_test.go`, checked by `go test` and by `check:learning`. 26 broken examples with the real Go 1.27 compile, vet or runtime message, rebuilt by `check:learning`. Diagrams for syntax, running, scheduler, memory, slices, copying, interfaces and channels. Compare tables for the five new lessons.
- [x] `loadQuiz` shows each quiz as a full program: the declarations the example uses, plus `init` and side-effecting package variables. All 66 snippets, as shown, compile and print the stated answer.
- [x] Checks: `check:learning` (157 refs, 32 lessons, 66 quizzes, 26 broken), `types:check`, `npm run check`, `npm run build`, `go vet`, `go test -C learn` (with `-race -tags=solution`), `TestEveryGoExerciseHasALessonPage`.
- [x] Phase 2 done: `iterators` (Bigger tools) and the **Thinking in Go** part (`idioms`, `design`, `readingcode`), each with a verified `learn/<id>` package. 36 lessons in total.
- [x] Phase 3 done: syntax decoder at 54 entries (newer features compiled first); **Read real code** tab (`course/decoder.ts`, 6 snippets checked against the source); **Go in one minute** and the ★ reader filter on the course index; recall cards in the Review tab; symbol chips in the code drawer.
- [x] Final checks: `check:learning` (36 lessons, 73 quizzes, 6 decoded snippets, 27 broken examples), all 73 quiz snippets compile and print their answer as shown, `types:check`, `npm run check`, `npm run build`, `go vet`, `go test ./...` (all green), `go test -C learn -race -tags=solution ./...`.
- [ ] Optional later: compare tables for the 27 older lessons; more diagrams (pointers, goroutines); more Read real code snippets (a job, a workflow step).
- Commits only when the user asks: the tree also holds earlier uncommitted work.
