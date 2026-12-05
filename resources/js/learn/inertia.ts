import { Cog, Database, FormInput, type LucideIcon, Navigation, Network, ShieldCheck, Wrench } from 'lucide-react';

import type { CodeRef } from './source';

/**
 * Every concept in the Inertia v3 docs, including the ones tucked inside other pages, mapped to
 * where Shipyard uses it. Each part we don't use says what it would do here and why it isn't
 * built: the Go adapter can't do it yet, or it doesn't fit this app.
 */
export interface InertiaConcept {
    id: string;
    /** The features of this concept Shipyard uses, short enough for a chip. */
    uses: string[];
    title: string;
    section: SectionId;
    /** The idea: what problem it solves and how it behaves. Not the syntax. */
    idea: string;
    /** How Shipyard uses it. Empty when it doesn't yet. */
    shipyard?: string;
    refs: CodeRef[];
    /** Learning hub topics that explain the same code in more depth. */
    topics: string[];
    /** Parts we don't use: what each would do here, and why it isn't built. */
    unused?: UnusedPart[];
    /** Parts that only exist for Laravel PHP (Blade, Wayfinder, Ziggy…), so they don't apply here. */
    phpOnly?: string;
    /** Path under https://inertiajs.com/docs/v3/ */
    docs: string;
}

export interface UnusedPart {
    part: string;
    /** A feature that would use it in Shipyard. */
    idea: string;
    /** Why it isn't built. */
    reason?: string;
    /** `adapter`: Laravel for Go has no support for it yet. `fit`: it doesn't suit Shipyard. */
    blocked: 'adapter' | 'fit';
}

export type Usage = 'used' | 'partly' | 'unused';

export const usageOf = (concept: InertiaConcept): Usage =>
    concept.refs.length === 0 ? 'unused' : concept.unused?.length ? 'partly' : 'used';

/** A layer of Inertia, like the Learning hub's scopes. */
export interface InertiaLayer {
    id: SectionId;
    title: string;
    icon: LucideIcon;
    /** What this layer is for. */
    summary: string;
    /** How a visit moves through it in Shipyard. */
    flow: string[];
    /** Where to start reading. */
    files: string[];
}

export type SectionId = 'how' | 'setup' | 'navigation' | 'forms' | 'data' | 'security' | 'behind';

export const layers: InertiaLayer[] = [
    {
        id: 'how',
        title: 'How Inertia works',
        icon: Network,
        summary:
            'Inertia replaces the API layer: the server picks a page component and its props, and the client draws it. Everything else builds on the page object and on when each prop is computed.',
        flow: [
            'Click a `<Link>`',
            'Fetch with `X-Inertia`',
            'Handler returns `inertia.Render`',
            'JSON page object',
            'Client swaps the component',
        ],
        files: ['bootstrap/app.go', 'routes/web.go'],
    },
    {
        id: 'setup',
        title: 'Setup',
        icon: Wrench,
        summary:
            'The two halves that boot Inertia: a root view and `inertia.Middleware` on the server; `createInertiaApp`, page resolution and types on the client.',
        flow: [
            'Root view prints the page',
            'Vite loads `app.tsx` + the page chunk',
            '`createInertiaApp` resolves the page',
            'The default layout wraps it',
        ],
        files: ['resources/views/app.html', 'resources/js/app.tsx', 'resources/js/types/inertia.d.ts'],
    },
    {
        id: 'navigation',
        title: 'Pages and navigation',
        icon: Navigation,
        summary:
            'Moving between pages without full reloads: links, manual and client-side visits, redirects, layouts that stay mounted, head tags, scroll and transitions.',
        flow: [
            '`<Link>` or `router.visit`',
            'Server answers, or redirects with 303',
            'Layout stays mounted',
            'Page, head and scroll update',
        ],
        files: ['resources/js/components/PageLink.tsx', 'resources/js/layouts/AppLayout.tsx', 'routes/web.go'],
    },
    {
        id: 'forms',
        title: 'Forms and requests',
        icon: FormInput,
        summary:
            'Sending data: `<Form>` and `useForm` for visits, `useHttp` for JSON calls that leave the page alone, optimistic updates, uploads and validation errors.',
        flow: [
            'Form submits',
            '`r.Validate[T]()` validates',
            'Errors back, or flash + 303',
            'Page updates or rolls back',
        ],
        files: [
            'resources/js/components/FormParts.tsx',
            'resources/js/pages/Tasks/Show.tsx',
            'handlers/projects/projects.go',
        ],
    },
    {
        id: 'data',
        title: 'Props and data loading',
        icon: Database,
        summary:
            'Which data reaches the page and when: shared, flashed, partial, deferred, merged, once, live, polled, prefetched, loaded on scroll, or remembered in history.',
        flow: [
            'Handler declares props',
            'Each prop’s type decides when it runs',
            'Client asks for more (reload, scroll, socket)',
            'Only those props come back',
        ],
        files: ['handlers/projects/projects.go', 'handlers/dashboard/dashboard.go', 'bootstrap/app.go'],
    },
    {
        id: 'security',
        title: 'Security',
        icon: ShieldCheck,
        summary:
            'Inertia keeps server-side auth: sessions, policies and CSRF work as usual, and history encryption hides private pages after logout.',
        flow: ['Session guard', 'Policy → `can` props', 'XSRF header on every visit', 'Logout clears history'],
        files: ['handlers/sessions/sessions.go', 'bootstrap/app.go'],
    },
    {
        id: 'behind',
        title: 'Behind the scenes',
        icon: Cog,
        summary:
            'What runs around every visit: asset versioning, SSR, error pages, global router events, tests and dev tools.',
        flow: [
            'Version check (409 → reload)',
            'SSR renders the first HTML',
            'Router events fire',
            'Tests assert the page',
        ],
        files: ['resources/js/app.tsx', 'middleware/middleware.go', 'tests/feature/inertia_features_test.go'],
    },
];

export const layerById = new Map(layers.map((layer) => [layer.id, layer]));

export type FeatureStatus = 'used' | 'idea' | 'skipped';

/** One row per feature: every chip a concept uses, and every part it doesn't. */
export interface InertiaFeature {
    feature: string;
    concept: InertiaConcept;
    status: FeatureStatus;
    note?: string;
}

/** A part the Go adapter can't do yet is one we could use; one that doesn't fit isn't needed here. */
export const featuresOf = (concept: InertiaConcept): InertiaFeature[] => [
    ...concept.uses.map((feature) => ({ feature, concept, status: 'used' as const })),
    ...(concept.unused ?? []).map((item) => ({
        feature: item.part,
        concept,
        status: item.blocked === 'adapter' ? ('idea' as const) : ('skipped' as const),
        note: item.reason ?? item.idea,
    })),
];

export const INERTIA_DOCS = 'https://inertiajs.com/docs/v3';

export const inertiaConcepts: InertiaConcept[] = [
    // ─── How Inertia works ──────────────────────────────────────────────────
    {
        id: 'protocol',
        uses: [
            'Page object',
            'X-Inertia header',
            '303 after PUT/PATCH/DELETE',
            '409 asset reload',
            'Fragment redirects (409)',
        ],
        title: 'The protocol: one app, two kinds of response',
        section: 'how',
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
        uses: ['inertia.Lazy', 'inertia.Optional', 'inertia.Defer', 'inertia.Always', 'Composed categories'],
        title: 'Prop evaluation: who decides when a prop is computed',
        section: 'how',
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
        uses: ['inertia.Middleware', 'Root view', 'inertia.ViewData'],
        title: 'Server setup: middleware and the root view',
        section: 'setup',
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
                idea: 'A second root template (say, a print layout) or a mount element not called `app`.',
                reason: 'Shipyard has one root view and mounts on `app`, so the defaults are right.',
                blocked: 'fit',
            },
        ],
        phpOnly:
            'Blade directives (`@inertia`, `@inertiaHead`): here they are `{{.Body}}` and `{{.Head}}` in a Go template.',
        docs: 'installation/server-side-setup',
    },
    {
        id: 'client-setup',
        uses: ['createInertiaApp', 'Vite page resolution', 'defaults', 'http.onRequest', 'config.set'],
        title: 'Client setup: createInertiaApp, defaults and the HTTP client',
        section: 'setup',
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
                idea: 'Pass the nonce so Inertia’s injected progress-bar styles pass a strict Content Security Policy.',
                reason: 'Shipyard sends no CSP header yet. Add the nonce in the same change that adds one.',
                blocked: 'fit',
            },
        ],
        docs: 'installation/client-side-setup',
    },
    {
        id: 'pages',
        uses: ['inertia.Render', 'Page components'],
        title: 'Pages: a component per screen',
        section: 'setup',
        idea: 'A page is a plain component that receives props from the server. The server names it (`"Projects/Show"`), the client resolves the file. Pages can declare their own layout.',
        shipyard:
            'Every handler returns `inertia.Render("Folder/Name", inertia.Props{…})` and the component lives at `resources/js/pages/Folder/Name.tsx`. `AssertInertia` in tests also checks that file exists, so a typo fails the test.',
        refs: [{ path: 'handlers/projects/projects.go', anchor: 'return inertia.Render("Projects/Index"', lines: 4 }],
        topics: ['projects.index'],
        docs: 'the-basics/pages',
    },
    {
        id: 'code-splitting',
        uses: ['Lazy page chunks', 'First-page preload'],
        title: 'Code splitting and preloading the first page',
        section: 'setup',
        idea: 'Each page becomes its own JS chunk, loaded on first visit to it, so the initial bundle stays small. The first page can be preloaded with a `<link rel=modulepreload>` so it doesn’t wait for `app.js` to ask for it.',
        shipyard:
            'The Vite plugin lazy-loads pages. The root view passes both `app.tsx` and the current page file to `vite`, so the first page’s chunk is preloaded in the HTML.',
        refs: [{ path: 'resources/views/app.html', anchor: '{{vite "resources/js/app.tsx"', lines: 1 }],
        topics: ['app.bootstrap'],
        docs: 'advanced/code-splitting',
    },
    {
        id: 'typescript',
        uses: ['sharedPageProps', 'flashDataType', 'layoutProps', 'useHttp generics'],
        title: 'TypeScript: typing shared props, flash and layout props',
        section: 'setup',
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
        uses: ['inertia.Props', 'inertia.RenderPage', 'json:"-" on secrets', 'Windowed lists'],
        title: 'Responses and props',
        section: 'navigation',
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
        uses: ['route.Inertia shorthand'],
        title: 'Routing and shorthand routes',
        section: 'navigation',
        idea: 'Routes live on the server, not in the client. A route that only shows a component needs no handler. The URL in the page object can be customized.',
        shipyard:
            '`route.Inertia("/about", "About")` renders static pages with no handler; the Learning pages, including this one, use the same shorthand. URLs in the frontend are plain strings.',
        refs: [{ path: 'routes/web.go', anchor: 'route.Inertia("/learn", "Learn/Index")', lines: 2 }],
        topics: ['public.about'],
        unused: [
            {
                part: 'Customizing the page URL',
                idea: 'Behind a proxy that rewrites paths, make page URLs match what the browser sees.',
                reason: 'The Go adapter always uses the request URI and has no hook like Laravel PHP’s `resolveUrlUsing`.',
                blocked: 'adapter',
            },
        ],
        phpOnly: 'Wayfinder and Ziggy (typed route helpers generated from PHP routes) have no Go equivalent.',
        docs: 'the-basics/routing',
    },
    {
        id: 'redirects',
        uses: ['303 upgrade', 'web.Back', 'inertia.Location'],
        title: 'Redirects: 303, back, fragments and leaving the app',
        section: 'navigation',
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
                idea: 'Keep `#section` when an old URL like `/article/old-slug#section` redirects to its new one.',
                reason: 'No Shipyard URL redirects to a page with sections. Redirecting a new comment to `#comment-12` would turn the comment form’s `only: ["comments"]` reload into a full visit.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/redirects',
    },
    {
        id: 'head',
        uses: ['serverHead', 'head.Merge', '<Head>', 'head-key'],
        title: 'Title and meta tags',
        section: 'navigation',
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
                idea: 'Append “· Shipyard” to every title the client sets.',
                reason: 'The server owns every title (`serverHead`), so the callback would never run.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/title-and-meta',
    },
    {
        id: 'links',
        uses: ['<Link>', 'prefetch', 'cacheTags', 'method="post" as="button"', 'data-loading'],
        title: 'Links',
        section: 'navigation',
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
                idea: 'Board links send `X-From: board` so the task page offers “Back to board”.',
                reason: 'A header is lost on reload and in shared links, so that state belongs in the URL.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/links',
    },
    {
        id: 'manual-visits',
        uses: ['router.get', 'router.patch', 'onStart/onFinish', 'showProgress: false', 'replace'],
        title: 'Manual visits',
        section: 'navigation',
        idea: '`router.visit/get/post/patch/delete` do from code what a link does from a click, with the same options plus callbacks (`onStart`, `onSuccess`, `onFinish`…). A newer visit cancels the previous one. v3.10 adds `router.query()`: a safe, repeatable request whose filters go in the body instead of the URL.',
        shipyard:
            'Search runs `router.get` with `only`, `replace` and `showProgress: false`, and uses `onStart`/`onFinish` for its spinner. The board drags with `router.patch`.',
        refs: [{ path: 'resources/js/pages/Search/Index.tsx', anchor: 'router.get(', lines: 14 }],
        topics: ['search.index'],
        unused: [
            {
                part: '`router.query()` (QUERY method)',
                idea: 'Send big, nested filters in the request body instead of the URL.',
                reason: 'The Go side is ready (`route.Match([]string{"QUERY"}, …)`, and the middleware turns a QUERY 302 into 303), but Shipyard’s filters are short and should stay shareable in the URL, which is what GET is for.',
                blocked: 'fit',
            },
            {
                part: 'Cancel tokens (`onCancelToken`)',
                idea: 'A Stop button that cancels a long request the user started.',
                reason: 'Uploads already cancel through `form.cancel()`, search cancels by starting a newer visit, and the export POST returns at once (the job runs on the queue).',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/manual-visits',
    },
    {
        id: 'client-side-visits',
        uses: ['router.push', 'router.replace', 'appendToProp', 'replaceProp'],
        title: 'Client-side visits and prop helpers',
        section: 'navigation',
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
        uses: ['component + pageProps'],
        title: 'Instant visits',
        section: 'navigation',
        idea: 'A link that already knows enough can draw the next page at once from props it builds itself, while the real request runs. When the server answers, its props replace the guesses.',
        shipyard:
            '`TaskLink` opens the task page instantly from the row you clicked (`component` + `pageProps`), then the server fills in comments, activity and permissions.',
        refs: [{ path: 'resources/js/components/tasks/TaskLink.tsx', anchor: 'component="Tasks/Show"', lines: 10 }],
        topics: ['tasks.index'],
        docs: 'the-basics/instant-visits',
    },
    {
        id: 'layouts',
        uses: ['Default layout by name', 'Persistent layout', 'Layout callback props', 'setLayoutProps'],
        title: 'Persistent layouts and layout props',
        section: 'navigation',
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
                idea: 'A settings layout with its own tabs inside `AppLayout`.',
                reason: 'Profile, security and API tokens all live on one page, so there is nothing to nest yet.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/layouts',
    },
    {
        id: 'view-transitions',
        uses: ['visitOptions default', 'viewTransition'],
        title: 'View transitions',
        section: 'navigation',
        idea: 'Visits can animate with the browser’s View Transitions API. It can be set per link, per visit or globally, with callbacks around the transition.',
        shipyard:
            'A `visitOptions` default turns it on for real page navigations only (GET, not async, not partial), and CSS names the page content as the animated area.',
        refs: [{ path: 'resources/js/app.tsx', anchor: 'visitOptions: (_href, options) => ({', lines: 4 }],
        topics: ['app.bootstrap'],
        docs: 'the-basics/view-transitions',
    },
    {
        id: 'scroll',
        uses: ['preserveScroll', 'scroll-region', 'Anchor links', 'Text fragments'],
        title: 'Scroll management',
        section: 'navigation',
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
        uses: ['Progress colour', 'showProgress: false', 'progress.start/set/finish'],
        title: 'Progress indicators',
        section: 'navigation',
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
        uses: ['<Form>', 'useFormContext', 'Cancel upload', 'transform'],
        title: 'The <Form> component',
        section: 'forms',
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
                idea: 'Post the checklist as `items[0].title`, `items[1].title` from plain inputs.',
                reason: 'The checklist saves each tick and rename at once, optimistically. A `<Form>` would trade that for a Save button.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/forms#form-component',
    },
    {
        id: 'use-form',
        uses: ['useForm', 'isDirty', 'setDefaults', 'transform', 'Remember key'],
        title: 'The form helper (useForm)',
        section: 'forms',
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
        uses: [],
        title: 'Precognition: live validation before submit',
        section: 'forms',
        idea: 'The form asks the server to run only the validation rules for the fields touched so far, without running the handler. Errors appear as you type, using the exact server rules.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Precognition requests',
                idea: 'Check “email already taken” and the password rules on the register form as you type.',
                reason: 'go.laravel.com v0.1.0 doesn’t answer `Precognition` requests. Until it does, this would be a small `useHttp` call to a validation endpoint.',
                blocked: 'adapter',
            },
        ],
        docs: 'the-basics/forms#precognition',
    },
    {
        id: 'use-http',
        uses: ['useHttp', 'cancel()'],
        title: 'HTTP requests without a visit (useHttp)',
        section: 'forms',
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
        uses: ['optimistic on router', 'optimistic on useForm', 'Rollback'],
        title: 'Optimistic updates',
        section: 'forms',
        idea: 'Show the result before the server answers by passing a function that returns the props you expect. If the request fails, Inertia rolls back. Concurrent updates stack correctly. Works on router visits, `<Form>`, `useForm` and `useHttp`.',
        shipyard:
            'Task status, the board, comments, likes, checklist, members, feature flags and the Learning-mode toggle all update optimistically.',
        refs: [{ path: 'resources/js/learn/LearningContext.tsx', anchor: 'router.patch(', lines: 12 }],
        topics: ['layout.learning', 'tasks.checklist'],
        docs: 'the-basics/optimistic-updates',
    },
    {
        id: 'file-uploads',
        uses: ['Multipart', 'Upload progress', 'Async upload', '413 → toast'],
        title: 'File uploads',
        section: 'forms',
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
                idea: 'Upload an avatar on a PATCH profile form, sent as POST with `_method`.',
                reason: 'Shipyard has no avatar uploads, and every upload route is a POST.',
                blocked: 'fit',
            },
        ],
        docs: 'the-basics/file-uploads',
    },
    {
        id: 'validation',
        uses: ['r.Validate', 'web.Fail', 'errors prop', 'Error bags'],
        title: 'Validation errors and error bags',
        section: 'forms',
        idea: 'The server validates, then redirects back with errors in the session. The client gets them as `errors` on the same page, keeps the typed input, and shows them. Error bags keep two forms on one page from showing each other’s errors.',
        shipyard:
            '`r.Validate[T]()` validates and `web.Fail(err)` redirects back with errors. The profile page has one bag per form (`profile`, `password`, `sessions`); tasks use `comment`, `checklist`, `task`.',
        refs: [{ path: 'resources/js/pages/Profile/Edit.tsx', anchor: 'errorBag="password"', lines: 3 }],
        topics: ['profile.update', 'projects.create'],
        unused: [
            {
                part: 'Multiple errors per field (`AllErrors`)',
                idea: 'Show every password rule that failed instead of only the first.',
                reason: 'The Go adapter only has a global `AllErrors` switch, which would turn every form’s errors into lists at once.',
                blocked: 'adapter',
            },
        ],
        docs: 'the-basics/validation',
    },

    // ─── Props and data loading ─────────────────────────────────────────────
    {
        id: 'shared-data',
        uses: ['Share func', 'Lazy shared props', 'Live shared prop', 'Shared once prop'],
        title: 'Shared data',
        section: 'data',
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
        uses: ['inertia.Flash', 'flash event', 'router.flash'],
        title: 'Flash data',
        section: 'data',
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
        uses: ['only', 'reset'],
        title: 'Partial reloads',
        section: 'data',
        idea: 'Ask the same page again for only some props (`only`) or all but some (`except`). Lazy props that weren’t asked for are never computed. `reset` drops the merged value of a prop before reloading it.',
        shipyard:
            'Polls, live props, search, filters and most mutations reload only what changed (`only: ["tasks"]`, `["pulse"]`, `["members"]`). Deleting a comment uses `reset: ["comments"]`.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse', 'projects.tasks'],
        unused: [
            {
                part: '`except`',
                idea: 'Reload everything except a heavy prop, like the activity feed.',
                reason: 'Every partial reload in Shipyard knows exactly which props changed, so `only` is the precise tool.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/partial-reloads',
    },
    {
        id: 'deferred',
        uses: ['inertia.Defer', 'Groups', '<Deferred>', '.Rescue()'],
        title: 'Deferred props',
        section: 'data',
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
        uses: ['.Merge()', '.Prepend()', '.MatchOn("id")'],
        title: 'Merging props',
        section: 'data',
        idea: 'A merge prop is added to what the client already has instead of replacing it: append, prepend, or deep-merge, matching items by a key so updates don’t duplicate rows. `reset` starts over.',
        shipyard:
            'Task comments are `.Merge().MatchOn("id")`, and `.Prepend()` when “Load earlier” asks for older ones, so a reloaded comment replaces itself.',
        refs: [{ path: 'handlers/tasks/tasks.go', anchor: '}).Merge().MatchOn("id")', lines: 4 }],
        topics: ['tasks.comments'],
        unused: [
            {
                part: 'Deep merge',
                idea: 'Grow a nested object like `{ by_project: { [id]: stats } }` as parts load.',
                reason: 'No Shipyard prop has that shape; reports load whole lists.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/merging-props',
    },
    {
        id: 'once',
        uses: ['inertia.Once', '.For(24h)'],
        title: 'Once props',
        section: 'data',
        idea: 'A prop the client keeps after the first time. Later visits to any page that declares it skip computing it, until it expires or is forced fresh. Good for slow-changing data like plans, countries, tips.',
        shipyard: 'Dashboard tips are `inertia.Once(…).For(24 * time.Hour)`; shared `project_colors` is once too.',
        refs: [{ path: 'handlers/dashboard/dashboard.go', anchor: '}).For(24 * time.Hour),' }],
        topics: ['dashboard.tips'],
        unused: [
            {
                part: 'Refreshing from the client',
                idea: 'A “New tip” button that reloads `only: ["tips"]`.',
                reason: 'The tips are a fixed list, so a refresh would return the same four.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/once-props',
    },
    {
        id: 'live',
        uses: ['.LiveOn', '.Throttle', 'BroadcastProps', 'broadcast.ToOthers', 'live event'],
        title: 'Live props',
        section: 'data',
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
        uses: ['usePoll'],
        title: 'Polling',
        section: 'data',
        idea: '`usePoll` reloads on an interval and stops when the component unmounts. It slows down in background tabs unless `keepAlive`, and can skip a tick while a request is still running.',
        shipyard: 'The dashboard pulse reloads `only: ["pulse"]` every 5 s.',
        refs: [{ path: 'resources/js/pages/Dashboard.tsx', anchor: "usePoll(5000, { only: ['pulse'] })" }],
        topics: ['dashboard.pulse'],
        docs: 'data-props/polling',
    },
    {
        id: 'prefetching',
        uses: ['Hover prefetch', 'Cache tags', 'flushAll', 'usePrefetch', 'router.prefetch', 'r.IsPrefetch()'],
        title: 'Prefetching and cache tags',
        section: 'data',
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
        uses: ['inertia.Optional', '<WhenVisible>', 'buffer'],
        title: 'Load when visible',
        section: 'data',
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
        uses: ['inertia.Scroll', '<InfiniteScroll>', 'manualAfter'],
        title: 'Infinite scroll',
        section: 'data',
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
                idea: 'Load older comments as you scroll up, like a chat.',
                reason: 'Comments are a merge prop with a `before` cursor, optimistic drafts and live appends. A scroll prop would rebuild that flow for little gain over “Load earlier”.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/infinite-scroll',
    },
    {
        id: 'remember',
        uses: ['useRemember'],
        title: 'Remembering state',
        section: 'data',
        idea: 'Local component state saved into the history entry, so Back brings back what you typed or toggled. Keys keep two components apart.',
        shipyard: 'The project search and global search boxes use `useRemember`.',
        refs: [{ path: 'resources/js/pages/Projects/Index.tsx', anchor: 'useRemember(filters.search' }],
        topics: ['projects.index'],
        unused: [
            {
                part: '`router.remember` / `router.restore`',
                idea: 'Remember state that lives outside React.',
                reason: 'Everything Shipyard remembers lives in components, where `useRemember` already covers it.',
                blocked: 'fit',
            },
        ],
        docs: 'data-props/remembering-state',
    },

    // ─── Security ───────────────────────────────────────────────────────────
    {
        id: 'auth',
        uses: ['Session guard', 'auth.Ability policies', 'can props'],
        title: 'Authentication and authorization',
        section: 'security',
        idea: 'Inertia has no auth of its own: the server keeps using sessions and policies. The client learns who you are from shared props, and what you may do from permission props the server computes.',
        shipyard:
            'The session guard, `auth.Ability` policies, and `can` props per page (`can.update`, `can.manage`) decide which buttons show.',
        refs: [{ path: 'handlers/projects/projects.go', anchor: '"can": map[string]bool{', lines: 4 }],
        topics: ['projects.policy', 'auth.login'],
        docs: 'security/authorization',
    },
    {
        id: 'csrf',
        uses: ['XSRF-TOKEN header', '419 → 303 back'],
        title: 'CSRF protection and expired pages',
        section: 'security',
        idea: 'Inertia reads the `XSRF-TOKEN` cookie and sends it back as a header, so forms need no hidden token. A 419 means the session expired: better to redirect back with a notice than show an error modal.',
        shipyard: 'The `Respond` error hook turns a 419 on an Inertia request into a 303 back with “The page expired”.',
        refs: [{ path: 'bootstrap/app.go', anchor: 'if res.Status == 419', lines: 5 }],
        topics: ['app.bootstrap'],
        docs: 'security/csrf-protection',
    },
    {
        id: 'history-encryption',
        uses: ['EncryptHistory', 'inertia.ClearHistory'],
        title: 'History encryption',
        section: 'security',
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
        uses: ['Manifest hash version', 'location event'],
        title: 'Asset versioning',
        section: 'behind',
        idea: 'Each response carries an asset version. After a deploy, a visit with an old version gets a 409 and the client does a full reload. A background request (poll, live reload) doesn’t reload, but fires a `location` event you can use to tell the user.',
        shipyard:
            'Laravel hashes the Vite manifest by default; Shipyard doesn’t override `Version`. A `location` listener shows “A new version of Shipyard is ready” with a Reload button, which is what a dashboard left polling after a deploy needs.',
        refs: [{ path: 'resources/js/app.tsx', anchor: "router.on('location'", lines: 8 }],
        topics: ['app.bootstrap'],
        docs: 'advanced/asset-versioning',
    },
    {
        id: 'ssr',
        uses: ['INERTIA_SSR', '<WhenMounted>', 'inertia.WithoutSSR'],
        title: 'Server-side rendering',
        section: 'behind',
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
        uses: ['ErrorPage', 'Fallback route', 'Respond method', 'Render hook'],
        title: 'Error handling',
        section: 'behind',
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
        uses: ['finish', 'networkError', 'httpException', 'location', 'flash', 'live', 'before'],
        title: 'Global router events',
        section: 'behind',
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
                idea: 'Track every navigation, Back included (analytics, “last visited”).',
                reason: 'Recent projects are recorded on the server, guarded by `r.IsPrefetch()`, and Shipyard has no analytics.',
                blocked: 'fit',
            },
        ],
        docs: 'advanced/events',
    },
    {
        id: 'testing',
        uses: ['AssertInertia', 'AssertProp', 'AssertDeferred', 'ReloadOnly', 'AssertFlash', 'LoadDeferredGroups'],
        title: 'Testing pages',
        section: 'behind',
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
        uses: [],
        title: 'Big integers',
        section: 'behind',
        idea: 'JSON numbers above 2^53 lose precision in JavaScript. With big integers on, the server sends them so the client can read them as `BigInt`.',
        refs: [],
        topics: [],
        unused: [
            {
                part: '`PreserveBigIntegers`',
                idea: 'Send 64-bit ids or byte totals so the client reads them as `BigInt` instead of rounding them.',
                reason: 'Shipyard’s ids are small auto-increment numbers. The Go adapter supports it, globally or per page, when that changes.',
                blocked: 'fit',
            },
        ],
        docs: 'advanced/big-integers',
    },
    {
        id: 'devtools',
        uses: [],
        title: 'DevTools',
        section: 'behind',
        idea: 'A browser extension that records every visit: props returned, which were deferred or merged, headers, timing, and client events.',
        refs: [],
        topics: [],
        unused: [
            {
                part: 'Inertia DevTools extension',
                idea: 'Watch the project page in the extension: the first visit, the deferred `stats` request, then live reloads of `tasks`.',
                reason: 'The richer timeline needs the server to speak the DevTools protocol; go.laravel.com v0.1.0 has no recorder.',
                blocked: 'adapter',
            },
        ],
        docs: 'advanced/devtools',
    },
];
