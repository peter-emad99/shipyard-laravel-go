import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Anchor,
    BarChart3,
    Bell,
    FolderKanban,
    GitCompareArrows,
    GraduationCap,
    Languages,
    Layers,
    LayoutDashboard,
    ListTodo,
    LogOut,
    Megaphone,
    Menu,
    PanelLeft,
    Route,
    Search,
    Settings,
    Shield,
    ToggleRight,
    Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useState } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/Avatar';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { parts } from '@/learn/course';
import { useProgress } from '@/learn/course/useProgress';
import { Explain } from '@/learn/Explain';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { colorDot } from '@/lib/format';
import { cn } from '@/lib/utils';

const SIDEBAR_KEY = 'shipyard.go.sidebar';

export default function AppLayout({
    children,
    project,
    wide = false,
}: {
    children: ReactNode;
    project?: string;
    wide?: boolean;
}) {
    return (
        <LearningProvider>
            <Head>
                <meta head-key="theme-color" name="theme-color" content="#0891b2" />
            </Head>
            <Shell project={project} wide={wide}>
                {children}
            </Shell>
        </LearningProvider>
    );
}

function Shell({ children, project: current, wide }: { children: ReactNode; project?: string; wide: boolean }) {
    const { props } = usePage();
    const { auth, features } = props;
    const [sidebarOpen, setSidebarOpen] = useState(true);

    useTheme(auth.preferences?.theme ?? 'system');

    useEffect(() => {
        try {
            if (localStorage.getItem(SIDEBAR_KEY) === 'closed') setSidebarOpen(false);
        } catch {
            // Private browsing can block storage.
        }
    }, []);

    const toggleSidebar = () => {
        setSidebarOpen((open) => {
            const next = !open;
            try {
                localStorage.setItem(SIDEBAR_KEY, next ? 'open' : 'closed');
            } catch {
                // Ignore storage errors.
            }
            return next;
        });
    };

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'b') {
                event.preventDefault();
                toggleSidebar();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    return (
        <div className="flex min-h-screen bg-sidebar text-foreground">
            <aside
                className={cn(
                    'sticky top-0 hidden h-screen shrink-0 flex-col gap-5 overflow-y-auto px-3 py-3 transition-[width,padding,opacity] duration-200 lg:flex',
                    sidebarOpen ? 'w-64 opacity-100' : 'w-0 overflow-hidden px-0 opacity-0',
                )}
            >
                <SidebarBrand className="px-2 pt-0.5" />
                <SidebarBody project={current} />
            </aside>

            <div className="flex min-w-0 flex-1 flex-col lg:p-2 lg:pl-0">
                <div className="flex min-h-screen flex-1 flex-col bg-background lg:min-h-0 lg:rounded-xl lg:border lg:shadow-xs">
                    {features.maintenance_banner === true && (
                        <Explain id="layout.banner">
                            <div className="flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-xs font-medium text-amber-950 lg:rounded-t-xl">
                                <Megaphone className="size-3.5 shrink-0" /> Scheduled maintenance tonight at 22:00 UTC.
                                Expect a few minutes of downtime.
                            </div>
                        </Explain>
                    )}

                    <TopBar project={current} sidebarOpen={sidebarOpen} onToggleSidebar={toggleSidebar} />

                    <main
                        data-page-content
                        tabIndex={-1}
                        className={cn(
                            'mx-auto grid w-full grid-cols-1 gap-6 px-4 py-5 pb-16 outline-none lg:px-8 lg:py-6',
                            !wide && 'max-w-[1360px]',
                        )}
                    >
                        {children}
                    </main>
                </div>
            </div>

            <FlashToasts status={props.status} />
            <Toaster theme={auth.preferences?.theme ?? 'system'} />
        </div>
    );
}

function TopBar({
    project,
    sidebarOpen,
    onToggleSidebar,
}: {
    project?: string;
    sidebarOpen: boolean;
    onToggleSidebar: () => void;
}) {
    const { auth, unread } = usePage().props;
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => router.on('navigate', () => setMobileOpen(false)), []);

    return (
        <header className="flex h-13 shrink-0 items-center justify-between gap-2 border-b px-4 lg:px-6">
            <div className="flex min-w-0 items-center gap-2">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                    <SheetTrigger
                        render={
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                className="-ml-1 lg:hidden"
                                aria-label="Open navigation"
                            />
                        }
                    >
                        <Menu className="size-4" />
                    </SheetTrigger>
                    <SheetContent side="left" className="w-72 gap-0 bg-sidebar p-0 sm:max-w-72">
                        <SheetHeader className="border-b px-4 py-3.5 pr-12">
                            <SheetTitle>
                                <SidebarBrand />
                            </SheetTitle>
                            <SheetDescription className="sr-only">Main navigation</SheetDescription>
                        </SheetHeader>
                        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-3">
                            <SidebarBody project={project} />
                        </div>
                    </SheetContent>
                </Sheet>

                <Button
                    variant="ghost"
                    size="icon-sm"
                    className="-ml-1 hidden lg:inline-flex"
                    onClick={onToggleSidebar}
                    aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
                    title="Toggle sidebar (⌘B)"
                >
                    <PanelLeft className="size-4" />
                </Button>

                <div className="lg:hidden">
                    <SidebarBrand compact />
                </div>

                <span className="hidden items-center gap-1.5 rounded-full border border-cyan-200 bg-cyan-50 px-2.5 py-0.5 text-xs font-medium text-cyan-800 lg:inline-flex dark:border-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-300">
                    <span className="size-1.5 rounded-full bg-cyan-500" />
                    Laravel for Go
                </span>
            </div>

            {auth.user && (
                <PageLink
                    href="/notifications"
                    aria-label={unread ? `Inbox (${unread} unread)` : 'Inbox'}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
                >
                    <Bell className="size-4" />
                    <UnreadBadge count={unread} />
                </PageLink>
            )}
        </header>
    );
}

function SidebarBrand({ className, compact = false }: { className?: string; compact?: boolean }) {
    const { auth, name } = usePage().props;

    return (
        <Link href={auth.user ? '/dashboard' : '/'} className={cn('flex items-center gap-2.5', className)}>
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-cyan-600 text-white shadow-xs dark:bg-cyan-500 dark:text-cyan-950">
                <Anchor className="size-4" />
            </span>
            <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-sm leading-tight font-semibold">{name}</span>
                {!compact && (
                    <span className="block truncate text-[11px] leading-tight text-cyan-700 dark:text-cyan-400">
                        Laravel for Go · Go 1.27
                    </span>
                )}
            </span>
        </Link>
    );
}

function SidebarBody({ project: current }: { project?: string }) {
    const { auth, recent_projects, unread } = usePage().props;
    const user = auth.user;

    return (
        <>
            <Explain id="layout.nav">
                <nav className="grid gap-0.5">
                    {user ? (
                        <>
                            <p className="px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Workspace
                            </p>
                            <NavLink href="/dashboard" icon={LayoutDashboard}>
                                Dashboard
                            </NavLink>
                            <NavLink href="/projects" icon={FolderKanban}>
                                Projects
                            </NavLink>
                            <NavLink href="/tasks" icon={ListTodo}>
                                My tasks
                            </NavLink>
                            <NavLink href="/notifications" icon={Bell} badge={<UnreadBadge count={unread} />}>
                                Inbox
                            </NavLink>
                            <NavLink href="/reports" icon={BarChart3}>
                                Reports
                            </NavLink>
                            <NavLink href="/search" icon={Search}>
                                Search
                            </NavLink>
                        </>
                    ) : (
                        <>
                            <NavLink href="/login" icon={LogOut}>
                                Log in
                            </NavLink>
                            <NavLink href="/register" icon={Users}>
                                Create account
                            </NavLink>
                        </>
                    )}
                    <p className="mt-4 px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        Learn
                    </p>
                    <NavLink href="/learn" icon={GraduationCap} exact>
                        Learning hub
                    </NavLink>
                    <NavLink href="/learn/inertia" icon={Layers}>
                        Inertia concepts
                    </NavLink>
                    <NavLink href="/language" icon={Languages}>
                        Go course
                    </NavLink>
                    <CourseLinks />
                    <NavLink href="/tours" icon={Route}>
                        Code tours
                    </NavLink>
                    <NavLink href="/compare" icon={GitCompareArrows}>
                        PHP vs Go
                    </NavLink>
                    {auth.is_admin && (
                        <>
                            <p className="mt-4 px-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                                Admin
                            </p>
                            <NavLink href="/admin/features" icon={ToggleRight}>
                                Feature flags
                            </NavLink>
                            <NavLink href="/admin/users" icon={Shield}>
                                Users
                            </NavLink>
                        </>
                    )}
                </nav>
            </Explain>

            {recent_projects && recent_projects.length > 0 && (
                <div className="grid gap-1">
                    <p className="px-2 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        Recent
                    </p>
                    {recent_projects.map((project) => (
                        <PageLink
                            key={project.slug}
                            href={`/projects/${project.slug}`}
                            aria-current={project.slug === current ? 'true' : undefined}
                            className={cn(
                                'flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm hover:bg-sidebar-accent',
                                project.slug === current &&
                                    'bg-sidebar-accent font-medium text-sidebar-accent-foreground',
                            )}
                        >
                            <span className={cn('size-2 shrink-0 rounded-full', colorDot[project.color])} />
                            <span className="truncate">{project.name}</span>
                        </PageLink>
                    ))}
                </div>
            )}

            <div className="mt-auto grid gap-2 pt-2">
                <LearningToggle />
                {user && (
                    <Explain id="layout.shared">
                        <div className="flex items-center gap-2 rounded-lg border bg-card p-2">
                            <Avatar user={user} className="size-8" />
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-sm font-medium">{user.name}</p>
                                <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                            </div>
                            <Link href="/profile" className="rounded p-1 hover:bg-accent" title="Profile">
                                <Settings className="size-4" />
                            </Link>
                            <Link
                                href="/logout"
                                method="post"
                                as="button"
                                className="rounded p-1 hover:bg-accent"
                                title="Log out"
                            >
                                <LogOut className="size-4" />
                            </Link>
                        </div>
                    </Explain>
                )}
            </div>
        </>
    );
}

/** Nested under Go course while you're in it, mirroring Rust's sidebar outline. */
function CourseLinks() {
    const path = usePage().url.split(/[?#]/)[0];
    const { lesson: progressOf } = useProgress();

    if (path !== '/language' && !path.startsWith('/language/')) return null;

    return (
        <ol className="mb-1 ml-4 grid gap-0.5 border-l border-cyan-200/80 pl-2 dark:border-cyan-900/60">
            {parts.map((part) => {
                const mastered = part.lessons.filter(({ id }) => progressOf(id).status === 'Mastered').length;
                const firstId = part.lessons[0]?.id;
                const active = part.lessons.some(({ id }) => path === `/language/${id}`);
                return (
                    <li key={part.id}>
                        <PageLink
                            href={firstId ? `/language/${firstId}` : '/language'}
                            className={cn(
                                'flex items-center justify-between gap-2 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground',
                                active && 'bg-sidebar-accent font-medium text-foreground',
                            )}
                        >
                            <span className="truncate">{part.title}</span>
                            <span className="shrink-0 text-[10px] tabular-nums opacity-70">
                                {mastered}/{part.lessons.length}
                            </span>
                        </PageLink>
                    </li>
                );
            })}
            <li>
                <PageLink
                    href="/language?tab=syntax"
                    className="block rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-sidebar-accent hover:text-foreground"
                >
                    Syntax decoder
                </PageLink>
            </li>
        </ol>
    );
}

function NavLink({
    href,
    icon: Icon,
    badge,
    exact = false,
    children,
}: {
    href: string;
    icon: typeof Bell;
    badge?: ReactNode;
    /** Match only this path (query string ignored), not the pages under it. */
    exact?: boolean;
    children: ReactNode;
}) {
    const { url } = usePage();
    const path = url.split('?')[0];
    const active = exact ? path === href : path === href || path.startsWith(`${href}/`);

    return (
        <PageLink
            href={href}
            className={cn(
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-sidebar-foreground/75 transition hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-loading:animate-pulse data-loading:cursor-progress',
                active &&
                    'bg-background font-medium text-foreground shadow-xs ring-1 ring-cyan-200 dark:bg-zinc-900 dark:ring-cyan-900/70',
            )}
        >
            <Icon className={cn('size-4', active && 'text-cyan-600 dark:text-cyan-400')} />
            <span className="flex-1">{children}</span>
            {badge}
        </PageLink>
    );
}

function UnreadBadge({ count }: { count?: number }) {
    if (!count) return null;

    return (
        <Explain id="layout.unread" inline>
            <span className="rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground tabular-nums">
                {count}
            </span>
        </Explain>
    );
}

function LearningToggle() {
    const { enabled, toggle } = useLearning();

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
            if (event.key.toLowerCase() !== 'l') return;
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            event.preventDefault();
            toggle();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [toggle]);

    return (
        <Explain id="layout.learning">
            <label
                className={cn(
                    'flex w-full cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors',
                    enabled
                        ? 'border-cyan-300 bg-cyan-50 text-cyan-900 dark:border-cyan-800 dark:bg-cyan-950/70 dark:text-cyan-200'
                        : 'bg-card hover:bg-accent',
                )}
            >
                <GraduationCap className="size-4 shrink-0" />
                <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5 font-medium">
                        Learning mode
                        <kbd className="rounded border bg-background/70 px-1 py-0.5 font-mono text-[10px] font-normal text-muted-foreground">
                            Alt+L
                        </kbd>
                    </span>
                    <span className="block text-xs opacity-70">
                        {enabled ? 'Showing how each part is built' : 'Off'}
                    </span>
                </span>
                <Switch checked={enabled} onCheckedChange={toggle} aria-label="Learning mode" />
            </label>
        </Explain>
    );
}

function FlashToasts({ status }: { status: string | null }) {
    const { enabled, open } = useLearning();
    const show = useEffectEvent((message: string) =>
        toast(message, { action: enabled ? { label: 'How?', onClick: () => open('layout.flash') } : undefined }),
    );

    // The flash event fires once per response, so the same message saved twice shows twice.
    useEffect(
        () =>
            router.on('flash', ({ detail: { flash } }) => {
                if (typeof flash.toast === 'string') show(flash.toast);
            }),
        [],
    );

    useEffect(() => {
        if (status) toast(status, { id: status });
    }, [status]);

    return null;
}

function useTheme(theme: string) {
    useEffect(() => {
        const media = window.matchMedia('(prefers-color-scheme: dark)');
        const apply = () => {
            const dark = theme === 'dark' || (theme === 'system' && media.matches);
            document.documentElement.classList.toggle('dark', dark);
        };
        apply();
        try {
            localStorage.setItem('shipyard.theme', theme);
        } catch {
            // Private browsing can block storage; system theme still works.
        }
        media.addEventListener('change', apply);
        return () => media.removeEventListener('change', apply);
    }, [theme]);
}
