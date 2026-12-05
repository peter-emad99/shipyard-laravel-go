import { Head, Link, router, usePage } from '@inertiajs/react';
import {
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
    Route,
    Search,
    Settings,
    Shield,
    ToggleRight,
    Users,
} from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent } from 'react';
import { toast } from 'sonner';

import { Avatar } from '@/components/Avatar';
import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { Switch } from '@/components/ui/switch';
import { Explain } from '@/learn/Explain';
import { LearningProvider, useLearning } from '@/learn/LearningContext';
import { colorDot } from '@/lib/format';
import { cn } from '@/lib/utils';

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
                <meta head-key="theme-color" name="theme-color" content="#7c3aed" />
            </Head>
            <Shell project={project} wide={wide}>
                {children}
            </Shell>
        </LearningProvider>
    );
}

function Shell({ children, project: current, wide }: { children: ReactNode; project?: string; wide: boolean }) {
    const { props } = usePage();
    const { auth, features, recent_projects, unread } = props;
    const user = auth.user;

    useTheme(auth.preferences?.theme ?? 'system');

    return (
        <div className="min-h-screen bg-zinc-50/60 dark:bg-zinc-950">
            {features.maintenance_banner === true && (
                <Explain id="layout.banner">
                    <div className="flex items-center justify-center gap-2 bg-amber-400 px-4 py-2 text-sm font-medium text-amber-950">
                        <Megaphone className="size-4" /> Scheduled maintenance tonight at 22:00 UTC. Expect a few
                        minutes of downtime.
                    </div>
                </Explain>
            )}

            <div className={cn('mx-auto flex gap-6 px-4 py-4 lg:px-6', !wide && 'max-w-[1400px]')}>
                <aside className="sticky top-4 hidden h-[calc(100vh-2rem)] w-60 shrink-0 flex-col gap-6 lg:flex">
                    <Link href={user ? '/dashboard' : '/'} className="flex items-center gap-2 px-2 pt-1">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-500 text-sm font-bold text-white shadow">
                            ⚓
                        </span>
                        <span className="text-lg font-semibold tracking-tight">{props.name}</span>
                    </Link>

                    <Explain id="layout.nav">
                        <nav className="grid gap-0.5">
                            {user ? (
                                <>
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
                                        'flex items-center gap-2 truncate rounded-md px-2 py-1.5 text-sm hover:bg-accent',
                                        project.slug === current && 'bg-accent font-medium',
                                    )}
                                >
                                    <span className={cn('size-2 shrink-0 rounded-full', colorDot[project.color])} />
                                    <span className="truncate">{project.name}</span>
                                </PageLink>
                            ))}
                        </div>
                    )}

                    <div className="mt-auto grid gap-2">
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
                </aside>

                <div className="min-w-0 flex-1">
                    <MobileNav />
                    <main data-page-content className="grid grid-cols-1 gap-6 pb-16">
                        {children}
                    </main>
                </div>
            </div>

            <FlashToasts status={props.status} />
            <Toaster theme={auth.preferences?.theme ?? 'system'} />
        </div>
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
                'flex items-center gap-2.5 rounded-md px-2 py-1.5 text-sm text-zinc-600 transition hover:bg-accent hover:text-foreground data-loading:animate-pulse data-loading:cursor-progress dark:text-zinc-400',
                active &&
                    'bg-white font-medium text-foreground shadow-sm ring-1 ring-zinc-200 dark:bg-zinc-900 dark:ring-zinc-800',
            )}
        >
            <Icon className="size-4" />
            <span className="flex-1">{children}</span>
            {badge}
        </PageLink>
    );
}

function UnreadBadge({ count }: { count?: number }) {
    if (!count) return null;

    return (
        <Explain id="layout.unread" inline>
            <span className="rounded-full bg-violet-600 px-1.5 text-[10px] font-semibold text-white tabular-nums">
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
                        ? 'border-violet-300 bg-violet-50 text-violet-800 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-200'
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

function MobileNav() {
    const { url, props } = usePage();
    const { auth, unread } = props;
    const { enabled, toggle } = useLearning();
    const links = auth.user
        ? [
              ['/dashboard', 'Dashboard'],
              ['/projects', 'Projects'],
              ['/tasks', 'Tasks'],
              ['/notifications', unread ? `Inbox (${unread})` : 'Inbox'],
              ['/reports', 'Reports'],
              ['/search', 'Search'],
              ['/learn', 'Learn'],
              ['/learn/inertia', 'Inertia'],
              ['/language', 'Go course'],
              ['/tours', 'Tours'],
              ['/compare', 'PHP vs Go'],
              ['/profile', 'Profile'],
          ]
        : [
              ['/login', 'Log in'],
              ['/learn', 'Learn'],
              ['/learn/inertia', 'Inertia'],
              ['/language', 'Go course'],
              ['/tours', 'Tours'],
              ['/compare', 'PHP vs Go'],
          ];

    return (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 lg:hidden">
            <span className="mr-1 font-semibold">⚓</span>
            {links.map(([href, label]) => {
                const path = url.split('?')[0];
                const active = href === '/learn' ? path === href : path === href || path.startsWith(`${href}/`);
                return (
                    <PageLink
                        key={href}
                        href={href}
                        className={cn(
                            'shrink-0 rounded-md border bg-card px-2.5 py-1 text-sm transition-colors',
                            active &&
                                'border-violet-300 bg-violet-50 font-medium text-violet-900 dark:border-violet-800 dark:bg-violet-950 dark:text-violet-100',
                        )}
                    >
                        {label}
                    </PageLink>
                );
            })}
            <Button variant={enabled ? 'secondary' : 'outline'} size="sm" onClick={toggle}>
                🎓 {enabled ? 'On' : 'Off'}
            </Button>
        </div>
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
