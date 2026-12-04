import type { CodeRef } from './source';

/**
 * Every concept in the Inertia v3 docs, including the ones tucked inside other pages, mapped to
 * where Shipyard uses it. Parts we don't use yet say why: the Go adapter can't do it yet, or it
 * doesn't fit this app.
 */
export interface InertiaConcept {
    id: string;
    title: string;
    section: InertiaSection;
    /** The idea: what problem it solves and how it behaves. Not the syntax. */
    idea: string;
    /** How Shipyard uses it. Empty when it doesn't yet. */
    shipyard?: string;
    refs: CodeRef[];
    /** Learning hub topics that explain the same code in more depth. */
    topics: string[];
    /** Parts we don't use, each with what it would do here and why it isn't built. */
    unused?: UnusedPart[];
    /** Parts that only exist for Laravel PHP (Blade, Wayfinder, Ziggy…), so they don't apply here. */
    phpOnly?: string;
    /** Path under https://inertiajs.com/docs/v3/ */
    docs: string;
}

export interface UnusedPart {
    part: string;
    idea: string;
    /** `adapter`: Laravel for Go has no support for it yet. `fit`: it doesn't suit Shipyard. */
    blocked: 'adapter' | 'fit';
}

export type Usage = 'used' | 'partly' | 'unused';

export const usageOf = (concept: InertiaConcept): Usage =>
    concept.refs.length === 0 ? 'unused' : concept.unused?.length ? 'partly' : 'used';

export const sections = [
    'How Inertia works',
    'Setup',
    'Pages and navigation',
    'Forms and requests',
    'Props and data loading',
    'Security',
    'Behind the scenes',
] as const;

export type InertiaSection = (typeof sections)[number];

export const INERTIA_DOCS = 'https://inertiajs.com/docs/v3';

export const inertiaConcepts: InertiaConcept[] = [
    // ─── How Inertia works ──────────────────────────────────────────────────
    {
        id: 'protocol',
        title: 'The protocol: one app, two kinds of response',
        section: 'How Inertia works',
        idea: 'The first visit gets a full HTML page with the page object (component name, props, URL, version) embedded in it. After that, every click is a fetch with an `X-Inertia` header and the server answers with just the page object as JSON. The client swaps the component and props, and pushes the URL to history. There is no API layer: the server picks the component, the browser draws it.',
        shipyard:
            '`inertia.Middleware` sits in the web middleware group. It reads `X-Inertia`, `X-Inertia-Partial-Data`, `X-Inertia-Version`, adds shared props, turns 302 into 303 after PUT/PATCH/DELETE/QUERY, answers 409 when assets changed, and sends a 409 with `X-Inertia-Redirect` when a redirect target has a `#fragment`. The root view prints the page with `{{.Body}}`.',
        refs: [
            { path: 'bootstrap/app.go', anchor: 'm.Web.Append(inertia.Middleware{', lines: 5 },
            { path: 'resources/views/app.html', anchor: '{{.Body}}', lines: 1 },
        ],
        topics: ['app.bootstrap'],
        docs: 'core-concepts/the-protocol',
    },
    {
        id: 'prop-evaluation',
        title: 'Prop evaluation: who decides when a prop is computed',
        section: 'How Inertia works',
        idea: 'Every prop belongs to a category that decides when the server runs it: regular props run on every visit, lazy (function) props run only when included, optional props only when asked for by name, deferred props in a second request after the page draws, `always` props even on partial reloads that didn’t ask for them, once props only until the client has them. Categories compose: a deferred prop can also merge or be live.',
        shipyard:
            'The project page mixes lazy + live (`project`, `tasks`), deferred + live (`stats`) and optional + live (`activity`). Wrapping queries in `inertia.Lazy(func(ctx) …)` is the habit, so a partial reload for `tasks` skips the others. The shared `features` flags are `inertia.Always`, so even a poll for `pulse` brings back a flag an admin just turned off.',
        refs: [
            { path: 'handlers/projects/projects.go', anchor: '"tasks": inertia.Lazy(', lines: 19 },
            { path: 'bootstrap/app.go', anchor: '"features": inertia.Always(featureProps),' },
        ],
        topics: ['projects.tasks', 'projects.stats', 'admin.features'],
        docs: 'core-concepts/the-protocol#prop-evaluation-model',
    },

    // ─── Setup ──────────────────────────────────────────────────────────────
    {
        id: 'server-setup',
        title: 'Server setup: middleware and the root view',
        section: 'Setup',
        idea: 'The server side needs two things: a root HTML template with a place for the page and the head tags, and a middleware that shares data, sets the asset version and configures the adapter. The root template can also get data that never reaches the page component.',
        shipyard:
            '`resources/views/app.html` is the root view. `inertia.Middleware{Share, ErrorPage, EncryptHistory}` configures the adapter. `RootTheme` calls `inertia.ViewData(r, "theme", …)`, so the first HTML already carries `class="dark"` for a user who chose dark on another device, before the inline script reads local storage.',
        refs: [
            { path: 'middleware/middleware.go', anchor: 'func RootTheme(' },
            { path: 'resources/views/app.html', anchor: '<html lang="en"', lines: 1 },
        ],
        topics: ['layout.shared', 'app.stability'],
        unused: [
            {
                part: '`RootView` and `RootID`',
                idea: 'Only needed for a second root template (say, a print layout) or a mount element not called `app`. Shipyard has one of each, so the defaults are right.',
                blocked: 'fit',
            },
        ],
        phpOnly:
            'Blade directives (`@inertia`, `@inertiaHead`): here they are `{{.Body}}` and `{{.Head}}` in a Go template.',
        docs: 'installation/server-side-setup',
    },
    {
        id: 'client-setup',
        title: 'Client setup: createInertiaApp, defaults and the HTTP client',
        section: 'Setup',
        idea: '`createInertiaApp` boots the client: how to find a page by name, which layout wraps it, progress bar options, and `defaults` that every visit, form and prefetch inherits. Defaults can change at runtime with `config.set`. Inertia v3 ships its own fetch-based HTTP client (Axios is gone) whose interceptors see every request.',
        shipyard:
            'The `@inertiajs/vite` plugin resolves `resources/js/pages/*`. `app.tsx` sets `serverHead`, the progress colour, a layout by page name, prefetch defaults, a `visitOptions` default that turns on view transitions, and the Echo live transport. An `http.onRequest` interceptor adds `X-Timezone` to every request, which the dashboard pulse uses to show server time in your zone. On a Data Saver connection, `config.set` keeps prefetched pages for 5 minutes instead of 30 seconds.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: 'void createInertiaApp({' },
            { path: 'resources/js/app.tsx', anchor: 'http.onRequest(', lines: 8 },
            { path: 'handlers/dashboard/dashboard.go', anchor: 'func viewerZone(' },
        ],
        topics: ['app.bootstrap', 'dashboard.pulse'],
        unused: [
            {
                part: 'Content Security Policy nonce',
                idea: 'Needed once Shipyard sends a strict CSP header, so Inertia’s injected progress-bar styles are allowed. It sends no CSP header today, so there is no nonce to pass.',
                blocked: 'fit',
            },
        ],
        docs: 'installation/client-side-setup',
    },
    {
        id: 'pages',
        title: 'Pages: a component per screen',
        section: 'Setup',
        idea: 'A page is a plain component that receives props from the server. The server names it (`"Projects/Show"`), the client resolves the file. Pages can declare their own layout.',
        shipyard:
            'Every handler returns `inertia.Render("Folder/Name", inertia.Props{…})` and the component lives at `resources/js/pages/Folder/Name.tsx`. `AssertInertia` in tests also checks that file exists, so a typo fails the test.',
        refs: [{ path: 'handlers/projects/projects.go', anchor: 'return inertia.Render("Projects/Index"', lines: 4 }],
        topics: ['projects.index'],
        docs: 'the-basics/pages',
    },
    {
        id: 'code-splitting',
        title: 'Code splitting and preloading the first page',
        section: 'Setup',
        idea: 'Each page becomes its own JS chunk, loaded on first visit to it, so the initial bundle stays small. The first page can be preloaded with a `<link rel=modulepreload>` so it doesn’t wait for `app.js` to ask for it.',
        shipyard:
            'The Vite plugin lazy-loads pages. The root view passes both `app.tsx` and the current page file to `vite`, so the first page’s chunk is preloaded in the HTML.',
        refs: [{ path: 'resources/views/app.html', anchor: '{{vite "resources/js/app.tsx"', lines: 1 }],
        topics: ['app.bootstrap'],
        docs: 'advanced/code-splitting',
    },
    {
        id: 'typescript',
        title: 'TypeScript: typing shared props, flash and layout props',
        section: 'Setup',
        idea: 'Augmenting `InertiaConfig` types `usePage().props`, `flash`, error values and layout props across the whole app. `useForm<T>`, `useHttp<T, R>` and `<Form>` slot props are generic.',
        shipyard:
            '`types/inertia.d.ts` declares `sharedPageProps`, `flashDataType` and `layoutProps` once, so `usePage().props.auth`, `flash.toast` and `setLayoutProps({ wide })` are all checked. `useHttp<…, Assignable[]>` types the response.',
        refs: [{ path: 'resources/js/types/inertia.d.ts', anchor: "declare module '@inertiajs/core'" }],
        topics: ['layout.shared'],
        docs: 'advanced/typescript',
    },

    // ─── Pages and navigation ───────────────────────────────────────────────
    {
        id: 'responses',
        title: 'Responses and props',
        section: 'Pages and navigation',
        idea: 'A response is a component name plus props. Props should be exactly what the page shows, never whole models with secrets. The server can also attach headers, flash data, history flags, or skip SSR for one response. History state has a size limit, so big lists should be windowed.',
        shipyard:
            'Most handlers build an `inertia.Props` map; models hide secrets with `json:"-"`. Reports uses the Go-only typed form: a `Page` struct with `json` tags and a `Component()` method, passed to `inertia.RenderPage`, so a misspelled prop name is a compile error. Task comments come ten at a time, which keeps the biggest page well under the history limit.',
        refs: [
            { path: 'handlers/reports/reports.go', anchor: 'type Page struct' },
            { path: 'handlers/tasks/tasks.go', anchor: '"can": map[string]bool{', lines: 5 },
        ],
        topics: ['tasks.index', 'reports.throughput'],
        phpOnly:
            '`ProvidesInertiaProperty` interfaces: in Go any value that encodes to JSON, or a `*inertia.Prop`, works.',
        docs: 'the-basics/responses',
    },
    {
        id: 'routing',
        title: 'Routing and shorthand routes',
        section: 'Pages and navigation',
        idea: 'Routes live on the server, not in the client. A route that only shows a component needs no handler. The URL in the page object can be customized.',
        shipyard:
            '`route.Inertia("/about", "About")` renders static pages with no handler; the Learning pages, including this one, use the same shorthand. URLs in the frontend are plain strings.',
        refs: [{ path: 'routes/web.go', anchor: 'route.Inertia("/learn", "Learn/Index")', lines: 2 }],
        topics: ['public.about'],
        unused: [
            {
                part: 'Customizing the page URL',
                idea: 'Behind a proxy that rewrites paths, page URLs should match what the browser sees. The Go adapter always uses the request URI and has no hook like Laravel PHP’s `resolveUrlUsing`.',
                blocked: 'adapter',
            },
        ],
        phpOnly: 'Wayfinder and Ziggy (typed route helpers generated from PHP routes) have no Go equivalent.',
        docs: 'the-basics/routing',
    },
    {
        id: 'redirects',
        title: 'Redirects: 303, back, fragments and leaving the app',
        section: 'Pages and navigation',
        idea: 'After a PUT/PATCH/DELETE the server must redirect with 303 so the browser follows with GET. Back returns to the previous URL. An external URL needs a 409 + `X-Inertia-Location` so the client does a full `window.location` visit. A `#fragment` can be kept through a redirect.',
        shipyard:
            'Handlers return `web.Back()` or `web.Redirect(…)`, and the middleware upgrades them to 303. `/help` uses `inertia.Location` to leave for the Inertia docs.',
        refs: [
            { path: 'routes/web.go', anchor: 'return inertia.Location("https://inertiajs.com/docs/v3")' },
            { path: 'handlers/sessions/sessions.go', anchor: 'return web.Redirect("/")' },
        ],
        topics: ['public.about'],
        unused: [
            {
                part: 'Preserving fragments (`inertia.PreserveFragment`)',
                idea: 'For a URL that moved, like `/article/old-slug#section`. No Shipyard URL redirects to a page with sections. Redirecting a new comment to `#comment-12` would turn the comment form’s `only: ["comments"]` reload into a full visit, so the form keeps reloading in place.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/redirects',
    },
    {
        id: 'head',
        title: 'Title and meta tags',
        section: 'Pages and navigation',
        idea: '`<Head>` sets the title and meta tags from a page; several `<Head>` instances merge, the deepest wins. With `serverHead`, the server owns the head tags and swaps them on each visit, so SSR and crawlers see the right tags. `head-key` attributes stop duplicate tags.',
        shipyard:
            'Titles, descriptions and Open Graph come from Go (`head.Config` defaults, `.WithHead` per route, `head.Merge` per request) with `serverHead: true`. `<Head>` still sets what only the client knows, like the project’s colour as `theme-color`.',
        refs: [
            {
                path: 'handlers/projects/projects.go',
                anchor: 'head.Merge(r, head.Head{Title: project.Name, Description: desc})',
            },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: '<Head>', lines: 3 },
        ],
        topics: ['public.head'],
        unused: [
            {
                part: 'Title callback',
                idea: 'Appends “· Shipyard” to client-set titles. The server owns every title here, so a callback would never run.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/title-and-meta',
    },
    {
        id: 'links',
        title: 'Links',
        section: 'Pages and navigation',
        idea: '`<Link>` turns a click into an Inertia visit instead of a full page load. It can send other methods (`method="post" as="button"`), data and headers, replace history, keep state or scroll, reload only some props, and prefetch. v3 adds a `data-loading` attribute while its visit runs.',
        shipyard:
            '`PageLink` wraps `<Link>` with prefetch and cache tags. Log out is `method="post" as="button"`. Sidebar links pulse with `data-loading:animate-pulse` while their page loads, with no React state.',
        refs: [
            { path: 'resources/js/components/PageLink.tsx', anchor: 'return <Link href={href} prefetch' },
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: 'data-loading:animate-pulse', lines: 1 },
        ],
        topics: ['layout.nav'],
        unused: [
            {
                part: 'Custom `headers` on a link',
                idea: 'A board link could send `X-From: board` so the task page offers “Back to board”. A header is lost on reload and in shared links, so that state belongs in the URL instead.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/links',
    },
    {
        id: 'manual-visits',
        title: 'Manual visits',
        section: 'Pages and navigation',
        idea: '`router.visit/get/post/patch/delete` do from code what a link does from a click, with the same options plus callbacks (`onStart`, `onSuccess`, `onFinish`…). A newer visit cancels the previous one. v3.10 adds `router.query()`: a safe, repeatable request whose filters go in the body instead of the URL.',
        shipyard:
            'Search runs `router.get` with `only`, `replace` and `showProgress: false`, and uses `onStart`/`onFinish` for its spinner. The board drags with `router.patch`.',
        refs: [{ path: 'resources/js/pages/Search/Index.tsx', anchor: 'router.get(', lines: 14 }],
        topics: ['search.index'],
        unused: [
            {
                part: '`router.query()` (QUERY method)',
                idea: 'The Go side is ready (`route.Match([]string{"QUERY"}, …)`, and the middleware turns a QUERY 302 into 303). But every Shipyard filter is short and should stay shareable in the URL, which is what GET is for.',
                blocked: 'fit',
            },
            {
                part: 'Cancel tokens (`onCancelToken`)',
                idea: 'For a long request the user can stop. Uploads already cancel through `form.cancel()`, search cancels by starting a newer visit, and the export POST returns at once (the job runs on the queue).',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/manual-visits',
    },
    {
        id: 'client-side-visits',
        title: 'Client-side visits and prop helpers',
        section: 'Pages and navigation',
        idea: '`router.push` and `router.replace` change the URL and props without asking the server, and Back restores them. `router.replaceProp`, `appendToProp` and `prependToProp` edit one prop in place.',
        shipyard:
            'The project status filter uses `router.push`: every task is already loaded, so filtering needs no request, but the URL and Back button still work. Live comments use `appendToProp`/`replaceProp`. The Learning hub picks scopes with `router.replace`.',
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'router.push({', lines: 6 },
            {
                path: 'resources/js/pages/Tasks/Show.tsx',
                anchor: "router.appendToProp('comments', comment);",
                lines: 2,
            },
        ],
        topics: ['tasks.comments'],
        docs: 'the-basics/manual-visits#client-side-visits',
    },
    {
        id: 'instant-visits',
        title: 'Instant visits',
        section: 'Pages and navigation',
        idea: 'A link that already knows enough can draw the next page at once from props it builds itself, while the real request runs. When the server answers, its props replace the guesses.',
        shipyard:
            '`TaskLink` opens the task page instantly from the row you clicked (`component` + `pageProps`), then the server fills in comments, activity and permissions.',
        refs: [{ path: 'resources/js/components/tasks/TaskLink.tsx', anchor: 'component="Tasks/Show"', lines: 10 }],
        topics: ['tasks.index'],
        docs: 'the-basics/instant-visits',
    },
    {
        id: 'layouts',
        title: 'Persistent layouts and layout props',
        section: 'Pages and navigation',
        idea: 'A layout set outside the page component stays mounted between visits: the sidebar keeps its state, sockets stay open. Layouts can nest and be chosen by page name. Layout props let a page pass values up to its layout, statically (`Page.layout = props => ({…})`) or dynamically with `setLayoutProps`, which resets on the next page.',
        shipyard:
            '`createInertiaApp({ layout })` picks `AppLayout` or `GuestLayout` by page name. Project and task pages pass `project` to the layout with a callback, so the sidebar highlights it. The board view calls `setLayoutProps({ wide: true })` and the layout drops its max width to give four columns room.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: 'layout: (name) => {', lines: 5 },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: "setLayoutProps({ wide: view === 'board' });" },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: 'Show.layout = ({ project }: Props)' },
        ],
        topics: ['layout.shared', 'projects.board'],
        unused: [
            {
                part: 'Nested layouts',
                idea: 'A settings layout with its own tabs inside `AppLayout`. Profile, security and API tokens all live on one page, so there is nothing to nest yet.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/layouts',
    },
    {
        id: 'view-transitions',
        title: 'View transitions',
        section: 'Pages and navigation',
        idea: 'Visits can animate with the browser’s View Transitions API. It can be set per link, per visit or globally, with callbacks around the transition.',
        shipyard:
            'A `visitOptions` default turns it on for real page navigations only (GET, not async, not partial), and CSS names the page content as the animated area.',
        refs: [{ path: 'resources/js/app.tsx', anchor: 'visitOptions: (_href, options) => ({', lines: 4 }],
        topics: ['app.bootstrap'],
        docs: 'the-basics/view-transitions',
    },
    {
        id: 'scroll',
        title: 'Scroll management',
        section: 'Pages and navigation',
        idea: 'Inertia resets scroll to the top on a new page and restores it on Back. `preserveScroll` keeps it. Elements marked `scroll-region` get their own scroll remembered. Text fragments (`#:~:text=`) work when the text is in the first HTML, which means SSR.',
        shipyard:
            '`preserveScroll` on every in-place update. The project activity feed is a `scroll-region`. Each comment has a “Copy link” button that builds `#comment-12:~:text=first words`: the anchor scrolls to it, and with SSR on the browser also highlights the words.',
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: '<div scroll-region=""' },
            { path: 'resources/js/pages/Tasks/Show.tsx', anchor: 'function CopyCommentLink(' },
        ],
        topics: ['projects.activity', 'tasks.comments'],
        docs: 'advanced/scroll-management',
    },
    {
        id: 'progress',
        title: 'Progress indicators',
        section: 'Pages and navigation',
        idea: 'A top bar appears after a short delay on slow visits. It can be styled, driven from code (`progress.start/set/finish`), replaced with your own using events, or hidden per visit. Async visits hide it by default.',
        shipyard:
            'Violet bar set in `createInertiaApp`. Search hides it (`showProgress: false`) and shows its own spinner. The CSV export drives the same bar from its server-sent progress events.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: 'progress: {', lines: 3 },
            { path: 'resources/js/components/ExportMenu.tsx', anchor: 'topBar.start();', lines: 1 },
        ],
        topics: ['app.bootstrap', 'projects.export'],
        docs: 'advanced/progress-indicators',
    },

    // ─── Forms and requests ─────────────────────────────────────────────────
    {
        id: 'form-component',
        title: 'The <Form> component',
        section: 'Forms and requests',
        idea: 'A `<Form>` sends its inputs like a normal HTML form, but as an Inertia visit, and hands errors, `processing`, `progress`, `isDirty` and more to its children. It can transform data, reset on success or error, set new defaults, be cancelled, and is reachable by ref or by `useFormContext` from deep children. Dotted names (`user.name`, `tags[]`) nest data.',
        shipyard:
            'Login, register, passwords, invites and uploads use `<Form>`. `SubmitButton` and `UploadProgress` read the form through `useFormContext`, and the upload can be cancelled.',
        refs: [
            { path: 'resources/js/pages/auth/Login.tsx', anchor: '<Form', lines: 6 },
            { path: 'resources/js/components/FormParts.tsx', anchor: 'export function SubmitButton' },
        ],
        topics: ['auth.login'],
        unused: [
            {
                part: 'Dotted key notation',
                idea: 'The obvious candidate is the checklist editor, but it saves each tick and rename at once as JSON, optimistically. A `<Form>` with `items[0].title` inputs would trade that for a Save button.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/forms#form-component',
    },
    {
        id: 'use-form',
        title: 'The form helper (useForm)',
        section: 'Forms and requests',
        idea: 'For forms driven by state: `useForm` holds the data, errors and flags, tracks which fields changed, sets defaults, resets, and can remember itself in history so Back restores a half-filled form.',
        shipyard:
            'The task and project edit forms use `useForm` with `isDirty`, `setDefaults` and `transform`. The task form and the “New task” dialog pass a remember key, so a half-written task survives navigating away and pressing Back. The project edit form asks before you leave with unsaved changes (see Events).',
        refs: [
            {
                path: 'resources/js/pages/Tasks/Show.tsx',
                anchor: 'const form = useForm(`task-${task.id}`, formData(task));',
            },
            {
                path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx',
                anchor: "useForm('new-task'",
                lines: 1,
            },
        ],
        topics: ['tasks.edit', 'projects.edit'],
        docs: 'the-basics/forms#form-helper',
    },
    {
        id: 'precognition',
        title: 'Precognition: live validation before submit',
        section: 'Forms and requests',
        idea: 'The form asks the server to run only the validation rules for the fields touched so far, without running the handler. Errors appear as you type, using the exact server rules.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Precognition requests',
                idea: 'Check “email already taken” and password rules on the register form as you type. go.laravel.com v0.1.0 doesn’t answer `Precognition` requests, so today this would be a small `useHttp` call to a validation endpoint.',
                blocked: 'adapter',
            },
        ],
        docs: 'the-basics/forms#precognition',
    },
    {
        id: 'use-http',
        title: 'HTTP requests without a visit (useHttp)',
        section: 'Forms and requests',
        idea: '`useHttp` is `useForm` for requests that should not change the page: it calls a JSON endpoint and keeps the response, errors, processing state and cancellation, but leaves the URL and props alone.',
        shipyard:
            'The new-task dialog loads assignable people with `useHttp` when you pick a project, and cancels the call if you switch project.',
        refs: [
            {
                path: 'resources/js/components/tasks/NewTaskInProjectDialog.tsx',
                anchor: 'const people = useHttp<',
                lines: 6,
            },
        ],
        topics: ['projects.new-task'],
        docs: 'the-basics/http-requests',
    },
    {
        id: 'optimistic',
        title: 'Optimistic updates',
        section: 'Forms and requests',
        idea: 'Show the result before the server answers by passing a function that returns the props you expect. If the request fails, Inertia rolls back. Concurrent updates stack correctly. Works on router visits, `<Form>`, `useForm` and `useHttp`.',
        shipyard:
            'Task status, the board, comments, likes, checklist, members, feature flags and the Learning-mode toggle all update optimistically.',
        refs: [{ path: 'resources/js/learn/LearningContext.tsx', anchor: 'router.patch(', lines: 12 }],
        topics: ['layout.learning', 'tasks.checklist'],
        docs: 'the-basics/optimistic-updates',
    },
    {
        id: 'file-uploads',
        title: 'File uploads',
        section: 'Forms and requests',
        idea: 'When data contains a `File`, Inertia sends `multipart/form-data` automatically and reports upload progress. Browsers can’t send multipart with PUT/PATCH, so those are sent as POST with `_method`.',
        shipyard:
            'Task attachments upload with a progress bar and a Cancel button, in an async visit so you can keep browsing. A file over the body limit comes back as a plain 413, and an `httpException` listener turns it into a toast instead of the error modal.',
        refs: [
            { path: 'resources/js/components/FormParts.tsx', anchor: 'export function UploadProgress' },
            { path: 'resources/js/app.tsx', anchor: "router.on('httpException'", lines: 5 },
        ],
        topics: ['tasks.attachments'],
        unused: [
            {
                part: 'Uploads with PUT/PATCH (method spoofing)',
                idea: 'An avatar on the profile form would be the case, but Shipyard has no avatar uploads and every upload route is a POST.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/file-uploads',
    },
    {
        id: 'validation',
        title: 'Validation errors and error bags',
        section: 'Forms and requests',
        idea: 'The server validates, then redirects back with errors in the session. The client gets them as `errors` on the same page, keeps the typed input, and shows them. Error bags keep two forms on one page from showing each other’s errors.',
        shipyard:
            '`r.Validate[T]()` validates and `web.Fail(err)` redirects back with errors. The profile page has one bag per form (`profile`, `password`, `sessions`); tasks use `comment`, `checklist`, `task`.',
        refs: [{ path: 'resources/js/pages/Profile/Edit.tsx', anchor: 'errorBag="password"', lines: 3 }],
        topics: ['profile.update', 'projects.create'],
        unused: [
            {
                part: 'Multiple errors per field (`AllErrors`)',
                idea: 'Show every password rule that failed instead of only the first. The Go adapter only has a global `AllErrors` switch on the middleware, which would turn every form’s errors into lists at once.',
                blocked: 'adapter',
            },
        ],
        docs: 'the-basics/validation',
    },

    // ─── Props and data loading ─────────────────────────────────────────────
    {
        id: 'shared-data',
        title: 'Shared data',
        section: 'Props and data loading',
        idea: 'Props added to every response by the middleware: the signed-in user, flags, counts. Keep them small, make the expensive ones lazy so partial reloads skip them, and share slow-changing lists once.',
        shipyard:
            '`auth`, `features`, `name`, `status`, plus lazy `unread` (live) and `recent_projects`. `project_colors` is an `inertia.Once` of the validation rule’s list, so the colour picker and the server agree and the list is sent once per session.',
        refs: [
            { path: 'bootstrap/app.go', anchor: 'func share(' },
            { path: 'resources/js/components/ProjectFields.tsx', anchor: 'usePage().props.project_colors', lines: 1 },
        ],
        topics: ['layout.shared', 'projects.create'],
        docs: 'data-props/shared-data',
    },
    {
        id: 'flash',
        title: 'Flash data',
        section: 'Props and data loading',
        idea: 'One-time values for the next page only, like a toast. They live in `page.flash`, not in props, so they don’t come back on Back or reload. They can be read with `usePage().flash`, an `onFlash` callback, a global `flash` event, or set on the client with `router.flash`.',
        shipyard:
            'Handlers call `inertia.Flash(r, "toast", …)` before redirecting. The layout listens to the global `flash` event, which fires once per response, so saving twice shows two toasts. The new-task dialog flashes from the client with `router.flash`.',
        refs: [
            { path: 'handlers/projects/projects.go', anchor: 'inertia.Flash(r, "toast", "Project created.")' },
            { path: 'resources/js/layouts/AppLayout.tsx', anchor: "router.on('flash'", lines: 3 },
        ],
        topics: ['layout.flash'],
        docs: 'data-props/flash-data',
    },
    {
        id: 'partial-reloads',
        title: 'Partial reloads',
        section: 'Props and data loading',
        idea: 'Ask the same page again for only some props (`only`) or all but some (`except`). Lazy props that weren’t asked for are never computed. `reset` drops the merged value of a prop before reloading it.',
        shipyard:
            'Polls, live props, search, filters and most mutations reload only what changed (`only: ["tasks"]`, `["pulse"]`, `["members"]`). Deleting a comment uses `reset: ["comments"]`.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse', 'projects.tasks'],
        unused: [
            {
                part: '`except`',
                idea: 'Every partial reload in Shipyard knows exactly which props changed, so `only` is the precise tool. `except` would refetch everything else, including props nothing touched.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/partial-reloads',
    },
    {
        id: 'deferred',
        title: 'Deferred props',
        section: 'Props and data loading',
        idea: 'The page draws first, then Inertia fetches slow props in a follow-up request. Groups fetch together in parallel requests. `<Deferred>` shows a fallback, `reloading` while it refreshes, and a rescued prop that fails doesn’t break the page.',
        shipyard:
            'Reports defers six queries in two groups (`charts`, `lists`). The dashboard feed and insights are deferred; insights is `.Rescue()`d. Project stats are deferred and live.',
        refs: [
            { path: 'handlers/reports/reports.go', anchor: 'DailyThroughput: inertia.Defer(', lines: 6 },
            { path: 'handlers/dashboard/dashboard.go', anchor: '}, "insights").Rescue()' },
        ],
        topics: ['dashboard.activity', 'dashboard.insights', 'reports.throughput'],
        docs: 'data-props/deferred-props',
    },
    {
        id: 'merging',
        title: 'Merging props',
        section: 'Props and data loading',
        idea: 'A merge prop is added to what the client already has instead of replacing it: append, prepend, or deep-merge, matching items by a key so updates don’t duplicate rows. `reset` starts over.',
        shipyard:
            'Task comments are `.Merge().MatchOn("id")`, and `.Prepend()` when “Load earlier” asks for older ones, so a reloaded comment replaces itself.',
        refs: [{ path: 'handlers/tasks/tasks.go', anchor: '}).Merge().MatchOn("id")', lines: 4 }],
        topics: ['tasks.comments'],
        unused: [
            {
                part: 'Deep merge',
                idea: 'For a nested object that grows over time, like `{ by_project: { [id]: stats } }`. No Shipyard prop has that shape; reports load whole lists.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/merging-props',
    },
    {
        id: 'once',
        title: 'Once props',
        section: 'Props and data loading',
        idea: 'A prop the client keeps after the first time. Later visits to any page that declares it skip computing it, until it expires or is forced fresh. Good for slow-changing data like plans, countries, tips.',
        shipyard: 'Dashboard tips are `inertia.Once(…).For(24 * time.Hour)`; shared `project_colors` is once too.',
        refs: [{ path: 'handlers/dashboard/dashboard.go', anchor: '}).For(24 * time.Hour),' }],
        topics: ['dashboard.tips'],
        unused: [
            {
                part: 'Refreshing from the client',
                idea: 'A “New tip” button would `router.reload({ only: ["tips"] })`. The tips are a fixed list, so a refresh would return the same four.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/once-props',
    },
    {
        id: 'live',
        title: 'Live props',
        section: 'Props and data loading',
        idea: 'A prop tied to a broadcast event. When the event arrives, the client partially reloads just that prop (throttled), or uses values broadcast with the event without a request. Your own connection can be skipped, and a cancellable `live` event fires before each refresh.',
        shipyard:
            'Tasks, members, stats, activity, likes and the bell count are live over Reverb. Task reloads are throttled to one a second. `ProjectStatsRefreshed` sends the new stats in `BroadcastProps`, so no request follows. Events go out with `broadcast.ToOthers`. A `live` listener flashes the row a teammate changed before `tasks` reloads.',
        refs: [
            { path: 'handlers/projects/projects.go', anchor: 'Throttle(time.Second)', lines: 1 },
            { path: 'events/events.go', anchor: 'func (e ProjectStatsRefreshed) BroadcastProps() any {' },
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: "router.on('live'", lines: 9 },
        ],
        topics: ['layout.unread', 'projects.tasks', 'events.client'],
        phpOnly: 'Pusher and Action Cable transports: Shipyard uses Echo + Reverb.',
        docs: 'data-props/live-props',
    },
    {
        id: 'polling',
        title: 'Polling',
        section: 'Props and data loading',
        idea: '`usePoll` reloads on an interval and stops when the component unmounts. It slows down in background tabs unless `keepAlive`, and can skip a tick while a request is still running.',
        shipyard: 'The dashboard pulse reloads `only: ["pulse"]` every 5 s.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse'],
        docs: 'data-props/polling',
    },
    {
        id: 'prefetching',
        title: 'Prefetching and cache tags',
        section: 'Props and data loading',
        idea: 'Fetch a page before it’s clicked (on hover, mount or mousedown, or from code) and keep it for a while. Stale-while-revalidate shows the cached page and refreshes in the background. Tags let a mutation clear only the pages it affects. The server can tell a prefetch apart and skip side effects.',
        shipyard:
            '`PageLink` prefetches with tags per area; task mutations invalidate the `work` tag; any other mutation flushes everything. Opening a task’s ⋯ menu calls `router.prefetch`, so “Open” is instant. The project handler checks `r.IsPrefetch()` before recording a recent project, so hovering doesn’t count as visiting.',
        refs: [
            { path: 'resources/js/app.tsx', anchor: "router.on('finish'", lines: 3 },
            { path: 'resources/js/components/tasks/TaskMenu.tsx', anchor: 'router.prefetch(', lines: 1 },
            { path: 'handlers/projects/projects.go', anchor: 'if !r.IsPrefetch() {', lines: 3 },
        ],
        topics: ['layout.nav', 'projects.index'],
        docs: 'data-props/prefetching',
    },
    {
        id: 'when-visible',
        title: 'Load when visible',
        section: 'Props and data loading',
        idea: '`<WhenVisible>` loads an optional prop when its placeholder scrolls near the viewport (`buffer`), once or every time (`always`).',
        shipyard: 'The project activity feed is `inertia.Optional` and loads 300 px before it scrolls into view.',
        refs: [
            { path: 'resources/js/pages/Projects/Show.tsx', anchor: '<WhenVisible data="activity"' },
            { path: 'handlers/projects/projects.go', anchor: '"activity": inertia.Optional(' },
        ],
        topics: ['projects.activity'],
        docs: 'data-props/load-when-visible',
    },
    {
        id: 'infinite-scroll',
        title: 'Infinite scroll',
        section: 'Props and data loading',
        idea: 'A paginated scroll prop plus `<InfiniteScroll>` loads the next page as you near the end, merges it, and can keep the page number in the URL. It also supports reverse mode (chat), manual “Load more”, custom slots and scroll containers.',
        shipyard:
            'The inbox uses `inertia.Scroll` over a cursor paginator and `<InfiniteScroll>`. After three automatic pages it switches to a “Load more” button (`manualAfter={3}`), so the footer stays reachable.',
        refs: [
            { path: 'handlers/notifications/notifications.go', anchor: '"items": inertia.Scroll(' },
            { path: 'resources/js/pages/Notifications/Index.tsx', anchor: 'manualAfter={3}', lines: 1 },
        ],
        topics: ['inbox.scroll'],
        unused: [
            {
                part: 'Reverse mode',
                idea: 'Comments read like a chat, so reverse scroll could load older ones as you scroll up. They’re a merge prop with a `before` cursor, optimistic drafts and live appends; turning them into a scroll prop would rebuild that whole flow for little gain over “Load earlier”.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/infinite-scroll',
    },
    {
        id: 'remember',
        title: 'Remembering state',
        section: 'Props and data loading',
        idea: 'Local component state saved into the history entry, so Back brings back what you typed or toggled. Keys keep two components apart.',
        shipyard: 'The project search and global search boxes use `useRemember`.',
        refs: [{ path: 'resources/js/pages/Projects/Index.tsx', anchor: 'useRemember(filters.search' }],
        topics: ['projects.index'],
        unused: [
            {
                part: '`router.remember` / `router.restore`',
                idea: 'For state kept outside React. Everything Shipyard remembers lives in components, where `useRemember` already covers it.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/remembering-state',
    },

    // ─── Security ───────────────────────────────────────────────────────────
    {
        id: 'auth',
        title: 'Authentication and authorization',
        section: 'Security',
        idea: 'Inertia has no auth of its own: the server keeps using sessions and policies. The client learns who you are from shared props, and what you may do from permission props the server computes.',
        shipyard:
            'The session guard, `auth.Ability` policies, and `can` props per page (`can.update`, `can.manage`) decide which buttons show.',
        refs: [{ path: 'handlers/projects/projects.go', anchor: '"can": map[string]bool{', lines: 4 }],
        topics: ['projects.policy', 'auth.login'],
        docs: 'security/authorization',
    },
    {
        id: 'csrf',
        title: 'CSRF protection and expired pages',
        section: 'Security',
        idea: 'Inertia reads the `XSRF-TOKEN` cookie and sends it back as a header, so forms need no hidden token. A 419 means the session expired: better to redirect back with a notice than show an error modal.',
        shipyard: 'The `Respond` error hook turns a 419 on an Inertia request into a 303 back with “The page expired”.',
        refs: [{ path: 'bootstrap/app.go', anchor: 'if res.Status == 419', lines: 5 }],
        topics: ['app.bootstrap'],
        docs: 'security/csrf-protection',
    },
    {
        id: 'history-encryption',
        title: 'History encryption',
        section: 'Security',
        idea: 'Page props are kept in browser history. Encrypting them means that after logout, Back can’t show private pages: clearing history drops the key.',
        shipyard:
            '`EncryptHistory: true` for every page; logging out and deleting the account call `inertia.ClearHistory`.',
        refs: [
            { path: 'bootstrap/app.go', anchor: 'EncryptHistory: true,' },
            { path: 'handlers/sessions/sessions.go', anchor: 'inertia.ClearHistory(r)' },
        ],
        topics: ['auth.login'],
        docs: 'security/history-encryption',
    },

    // ─── Behind the scenes ──────────────────────────────────────────────────
    {
        id: 'asset-versioning',
        title: 'Asset versioning',
        section: 'Behind the scenes',
        idea: 'Each response carries an asset version. After a deploy, a visit with an old version gets a 409 and the client does a full reload. A background request (poll, live reload) doesn’t reload, but fires a `location` event you can use to tell the user.',
        shipyard:
            'Laravel hashes the Vite manifest by default; Shipyard doesn’t override `Version`. A `location` listener shows “A new version of Shipyard is ready” with a Reload button, which is what a dashboard left polling after a deploy needs.',
        refs: [{ path: 'resources/js/app.tsx', anchor: "router.on('location'", lines: 8 }],
        topics: ['app.bootstrap'],
        docs: 'advanced/asset-versioning',
    },
    {
        id: 'ssr',
        title: 'Server-side rendering',
        section: 'Behind the scenes',
        idea: 'A Node process renders the first page to HTML; React then hydrates it. Browser-only code goes in `<WhenMounted>`. SSR can be turned off per route or per response, and falls back to client rendering if the server is down.',
        shipyard:
            '`INERTIA_SSR=true`; `LocalTime` and presence use `<WhenMounted>`. A `WithoutSSR` route middleware calls `inertia.WithoutSSR(r)` for `/reports` and `/admin/*`: signed-in, chart-heavy and never indexed, so rendering them in Node first buys nothing.',
        refs: [
            { path: '.env.example', anchor: 'INERTIA_SSR=true' },
            { path: 'middleware/middleware.go', anchor: 'func WithoutSSR(' },
            { path: 'resources/js/components/Viewers.tsx', anchor: '<WhenMounted fallback=', lines: 3 },
        ],
        topics: ['app.ssr'],
        docs: 'advanced/server-side-rendering',
    },
    {
        id: 'error-handling',
        title: 'Error handling',
        section: 'Behind the scenes',
        idea: 'In development a server error shows in a modal. In production you render an Inertia error page for 403/404/500/503 so it keeps the app’s look.',
        shipyard:
            '`ErrorPage: "Error"` renders `pages/Error.tsx`, and a fallback route sends unknown URLs through it. `ProjectArchivedError` has a `Respond` method that renders its own page with a 423; rate limits get theirs from the `Render` hook.',
        refs: [
            { path: 'support/errors.go', anchor: 'func (e *ProjectArchivedError) Respond(' },
            { path: 'routes/web.go', anchor: 'route.Fallback(', lines: 3 },
        ],
        topics: ['errors.archived', 'errors.throttle'],
        docs: 'advanced/error-handling',
    },
    {
        id: 'events',
        title: 'Global router events',
        section: 'Behind the scenes',
        idea: 'Every visit fires events: `before` (cancellable), `start`, `progress`, `success`, `error`, `flash`, `httpException`, `networkError`, `finish`, `navigate`, `location`, `prefetching`, `prefetched`, `live`. Listeners return a remover, and returning `false` cancels.',
        shipyard:
            '`finish` flushes the prefetch cache after untagged mutations, `networkError` shows an offline toast, `httpException` explains a 413, `location` announces a deploy, `flash` drives toasts, `live` highlights rows. On the project edit form, `before` asks “Leave without saving?” while it is dirty.',
        refs: [
            { path: 'resources/js/pages/Projects/Edit.tsx', anchor: "router.on('before'", lines: 4 },
            { path: 'resources/js/app.tsx', anchor: "router.on('networkError'", lines: 4 },
        ],
        topics: ['projects.edit'],
        unused: [
            {
                part: '`navigate`',
                idea: 'For tracking every navigation, Back included (analytics, “last visited”). Shipyard records recent projects on the server, guarded by `r.IsPrefetch()`, and has no analytics.',
                blocked: 'fit',
            },
        ],
        docs: 'advanced/events',
    },
    {
        id: 'testing',
        title: 'Testing pages',
        section: 'Behind the scenes',
        idea: 'Endpoint tests check the component and props an Inertia response would send, including partial reloads, deferred groups and flash. Unit and end-to-end tests cover the client.',
        shipyard:
            'Feature tests use `AssertInertia`, `AssertProp`, `AssertDeferred` and `LoadDeferredProps`. Newer ones check that `features` survive `ReloadOnly("pulse")`, that creating a project flashes its toast exactly once (`AssertFlash`, then `Reload().AssertFlashMissing`), and that `LoadDeferredGroups("charts")` leaves the `lists` group alone.',
        refs: [
            { path: 'tests/feature/inertia_features_test.go', anchor: 'ReloadOnly("pulse")', lines: 4 },
            {
                path: 'tests/feature/inertia_features_test.go',
                anchor: 'AssertFlash("toast", "Project created.")',
                lines: 3,
            },
        ],
        topics: ['data.tests'],
        docs: 'advanced/testing',
    },
    {
        id: 'big-integers',
        title: 'Big integers',
        section: 'Behind the scenes',
        idea: 'JSON numbers above 2^53 lose precision in JavaScript. With big integers on, the server sends them so the client can read them as `BigInt`.',
        refs: [],
        topics: [],
        unused: [
            {
                part: '`PreserveBigIntegers`',
                idea: 'The Go adapter supports it, globally or per page. Shipyard’s ids are small auto-increment numbers, so nothing needs it; it would matter for Snowflake-style ids.',
                blocked: 'fit',
            },
        ],
        docs: 'advanced/big-integers',
    },
    {
        id: 'devtools',
        title: 'DevTools',
        section: 'Behind the scenes',
        idea: 'A browser extension that records every visit: props returned, which were deferred or merged, headers, timing, and client events.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Inertia DevTools extension',
                idea: 'The client side would work, but the richer timeline needs the server to speak the DevTools protocol (correlation headers and a read API). go.laravel.com v0.1.0 has no DevTools recorder.',
                blocked: 'adapter',
            },
        ],
        docs: 'advanced/devtools',
    },
];
