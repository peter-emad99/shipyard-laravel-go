# Learning improvements to apply to laravel-rust

A handoff for the agent working on `/Users/peter/Desktop/projects/laravel/laravel-rust` (`/rust`, `/learn`,
`/compare`). The same work is happening in laravel-go; see `LEARNING_PLAN.md` there. Check what already exists before
building anything. Items marked *(check)* may already be partly done in the Rust app.

## 1. Correctness first
- Re-verify every framework API named in `resources/js/learn/registry.ts`, `scopes.ts`, `comparison.ts` and `lessons.ts`
  against the installed `laravel` crate source and the app's code. In the Go app about 15 names were invented or wrong
  (rules in the wrong package, functions that don't exist, a status value that doesn't exist). Expect the same here.
- Quick check: pull every `path::Name` / `Type::method` from those files and grep for it in the crate and `src/`.
  Read every miss by hand.
- Check every `CodeRef` note: does the code really do what the note says?

## 2. Make answers checked by tests, not by prose
- **Predictions:** keep each prediction's code in `learn-rust/tests/predict_<lesson>.rs` and assert its output there.
  Add a script that checks the option marked correct in `behaviour.ts` equals the asserted output. Today the comment
  "checked by running the code" isn't enforced.
- **Broken code:** keep each `broken` snippet as a file that must fail. Add a script that compiles it and checks the
  documented error code (for example `E0382`) still appears.
- **Decoder snippets** (`decode.ts`): a script checks that each snippet, with the `[[…‖…]]` marks removed, still
  appears in the file at `path`.
- **Refs:** a script checks that every `path` and `anchor` in the learning files resolves. One command
  (`npm run check:learning`) runs all of these. Add it to CI.

## 3. Progress and review *(check)*
- Per-lesson status (Not started, Learning, Review needed, Mastered), confidence from 1 to 5, and a "teach it back" note
  written from memory. All stored in localStorage, with a "copy as session note" button.
- On the course index: a progress bar, a "continue where you left off" card and a "review due" callout.
- Recall questions feed a **Review practice** tab: Reveal and Hide all, shuffled order.

## 4. Navigation
- Course index tabs synced to the URL (`?tab=`): Lessons, Decoder or Symbols, Reference, Review.
- Lesson search plus status filters (All, Not started, In progress, Review needed, Mastered).
- On the lesson page: a sticky "On this page" outline and a full lesson list in a sidebar. On small screens, an "All
  lessons" sheet. `Alt+←` / `Alt+→` for previous and next. A "Mark mastered & next" button.
- A copy button on every code block.
- **Reader track** ★: mark the lessons that are enough to read this app's code, with a filter on the index. (The Rust
  app has a "short on time" sentence. Make it a real filter.)

## 5. Linking language and framework
- **Code drawer symbol chips:** detect the marks in any snippet (`&`, `&mut`, `?`, `.await`, `'a`, `::`, `!`, `|x|`,
  `dyn`, `impl`, `#[…]`) and show chips that link to the symbol or reference entry.
- **Hub → lesson links:** each Learning hub topic lists the Rust lessons it relies on, and each lesson lists the hub
  topics that use it.
- **Code tours** *(check)*: guided walks through one real request (route → middleware → handler → model → policy →
  response), with a question at each stop and the answer hidden until revealed.

## 6. Language content that may be missing *(check against the current 9 lessons)*
- **Modules, crates and Cargo:** `mod`, `use`, `pub(crate)`, the crate as the privacy boundary, `Cargo.toml` and
  `Cargo.lock` vs Composer, features, workspaces, editions, `cargo check`, `clippy` and `fmt`.
- **Iterators and closures in depth:** laziness, adapters, `collect` into different types, `Fn`, `FnMut` and `FnOnce`,
  and `move`.
- **Macros, read only:** how to read `macro_rules!`, derive and attribute macros, and how to see the expansion with
  `cargo expand`.
- **Thinking in Rust / idiomatic Rust:** newtypes, builders, `From`/`Into`/`TryFrom` conventions, "make illegal states
  unrepresentable", what clippy pushes you towards, naming conventions (`as_`, `to_`, `into_`).
- **Reading an unfamiliar Rust codebase:** start at `Cargo.toml` and `main.rs` or `lib.rs`, read the types first,
  use docs.rs and rust-analyzer.
- **Testing:** `#[test]`, `#[cfg(test)]` modules, integration tests, assertions, and table-style tests with arrays of cases.
- A searchable **compiler messages** list (error code, meaning, usual fix), filterable by text.

## 7. Content style that worked
- Each lesson opens with the question to ask while reading code, a PHP example side by side, and a PHP | JS | language
  table.
- Each failure mode is a concrete production story ("an unassigned task reaches `*task.AssigneeID`...") plus review
  questions ("When you review code, ask…").
- Exercises are optional. The goal is reading and understanding.

## 8. Inertia features the Go app built for `/learn/inertia` *(check: the Rust app is building its own list)*
Each unused part in laravel-go's `resources/js/learn/inertia.ts` carries `blocked: 'adapter' | 'fit'`, and the page
shows it as a badge. These were built in Go and may port:
- `inertia.Always` on the shared `features` flags, so a poll still refreshes them (Go test: `ReloadOnly("pulse")`).
- Root view data: a middleware puts the user's theme in the root template, so the first HTML has `class="dark"`.
- SSR excluded for `/reports` and `/admin/*` with a route middleware that turns SSR off per request.
- A typed page struct for Reports (`inertia.RenderPage`). Rust equivalent: a `Serialize` struct.
- `http.onRequest` adds `X-Timezone`; the dashboard pulse formats server time in that zone (falls back to UTC).
- `config.set('prefetch.cacheFor', '5m')` on Data Saver connections.
- `router.on('location')` shows "A new version is ready" when a background request sees a version change.
- `router.on('httpException')` turns a plain 413 upload response into a toast.
- `router.on('flash')` drives the toast layout instead of a `useEffect` on `usePage().flash`.
- `router.on('live')` flashes the task row a teammate changed (rows carry `data-task-id`).
- `router.on('before')` asks before leaving a dirty project edit form.
- `setLayoutProps({ wide })` on the board view, typed through `layoutProps` in `InertiaConfig`.
- `data-loading:` styling on sidebar links, programmatic `progress` during the CSV export,
  `router.prefetch` when a task's menu opens, `manualAfter={3}` on the inbox, a remembered new-task `useForm`,
  a shared once prop for project colours, and a "Copy link" on comments with `#comment-N:~:text=…`.

## 9. Built in the Go course since the first brief *(each is checked by a script or test)*

- **Multiple-choice predictions run as real code.** Each quiz is an `Example_*` function in `learn/<id>/quiz_test.go`.
  `go test` checks the output, and `check-learning.mjs` checks that `options[answer]` equals it. Rust: doctests or
  `#[test]` functions that assert on captured stdout, plus the same script check. 73 quizzes across 36 lessons.
- **The quiz shows a full program.** The loader includes only the declarations the example uses (found by name, repeated
  until nothing new is added), plus `init` and side-effecting statics. A script compiles every snippet *as shown* and
  compares the output.
- **Broken code with the real message.** 27 snippets (compile, vet, runtime). The script writes each one to a temp module,
  builds, vets or runs it, and requires every line of the documented message. For Rust, `rustc` error codes (`E0382`
  and so on) are ideal: check the code and the first line.
- **Read real code tab.** Snippets copied verbatim from the app with `[[code‖note]]` marks; click a piece to read what it
  is. The script strips the marks and checks the snippet still appears in its file (tabs read as 4 spaces).
- **Symbol chips in the code drawer.** Regex detectors find constructs in any opened file (`:=`, `defer`, `<-`, `.(T)`,
  `[T]`, struct tags…) and show the decoder entry inline. Rust: `?`, `&mut`, `'a`, `impl Trait`, `dyn`, `match`, `if let`,
  `.await`, `#[derive]`, `::<>`, `move ||`, `Box/Rc/Arc`.
- **Go in one minute** on the course index: PHP-FPM vs Node vs Go execution, side by side, then the six ideas that matter
  most, each linking to its lesson. Rust: PHP-FPM vs Node vs Tokio (async tasks, executor, `.await` points, `Send`).
- **How Go runs** part: `running` (binary, init order, one goroutine per request, shared package state), `scheduler`
  (G/M/P, netpoller as the hidden event loop, container-aware `GOMAXPROCS`), `memory` (escape analysis, GC, `GOMEMLIMIT`).
  Rust's version: compile to a binary, ownership instead of GC, the Tokio runtime and work stealing, blocking vs async.
- **Thinking in Go** part: `idioms`, `design` (DI by passing values, functional options, breaking import cycles with an
  `init()` hook), `readingcode` (start at the manifest and `main`, types first, `go doc`).
- **Iterators lesson** anchored to a real `LazyByID` loop in the export job.
- **Per lesson:** a "question to ask while reading" at the top, recall cards that also feed the Review tab, hub links,
  a ★ reader-track flag with a filter (22 of 36 lessons: enough to read the handlers, models and jobs), and step-through diagrams (slices, copying, interfaces and typed
  nil, channels, the scheduler, stack vs heap).
- **The syntax decoder** grew to 54 entries, with every newer feature compiled first (`new(expr)` in 1.26, generic aliases,
  `min/max/clear`, range over functions).
