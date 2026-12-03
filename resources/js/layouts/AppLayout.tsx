import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertTriangleIcon,
    AnchorIcon,
    BarChart3Icon,
    BellIcon,
    BookOpenIcon,
    CheckSquareIcon,
    CodeIcon,
    FolderKanbanIcon,
    GraduationCapIcon,
    LayoutDashboardIcon,
    LogOutIcon,
    MoonIcon,
    ScaleIcon,
    SearchIcon,
    SettingsIcon,
    ShieldCheckIcon,
    SlidersHorizontalIcon,
    SunIcon,
    UsersIcon,
    WifiOffIcon,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';

import { ProjectDot, userInitials } from '@/components/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { TooltipProvider } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { SharedProps } from '@/types/shipyard';

interface AppLayoutProps {
    children: ReactNode;
    title?: string;
    actions?: ReactNode;
}

export function AppLayout({ children, title, actions }: AppLayoutProps) {
    const page = usePage<SharedProps>();
    const { auth, features, unread, recent_projects, status } = page.props;
    const toast = typeof page.flash.toast === 'string' ? page.flash.toast : null;
    const offline = typeof page.flash.offline === 'string' ? page.flash.offline : null;
    const url = page.url;

    const [searchText, setSearchText] = useState('');
    const [dismissedToast, setDismissedToast] = useState<string | null>(null);

    const theme = auth.preferences?.theme ?? 'system';
    const learningMode = auth.preferences?.learning_mode ?? false;

    useEffect(() => {
        if (typeof document === 'undefined') return;
        const root = document.documentElement;
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        const isDark = theme === 'dark' || (theme === 'system' && prefersDark);
        root.classList.toggle('dark', isDark);
    }, [theme]);

    function updatePreference(patch: Partial<{ theme: string; digest: boolean; learning_mode: boolean }>) {
        router.patch('/preferences', patch, {
            preserveScroll: true,
            preserveState: true,
        });
    }

    function submitSearch(e: React.FormEvent) {
        e.preventDefault();
        router.get('/search', { q: searchText });
    }

    const navItems = [
        { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboardIcon },
        { href: '/projects', label: 'Projects', icon: FolderKanbanIcon },
        { href: '/tasks', label: 'Tasks', icon: CheckSquareIcon },
        { href: '/notifications', label: 'Inbox', icon: BellIcon, badge: unread && unread > 0 ? unread : undefined },
        { href: '/reports', label: 'Reports', icon: BarChart3Icon },
    ];

    const learnItems = [
        { href: '/learn', label: 'Feature Matrix', icon: BookOpenIcon },
        { href: '/compare', label: 'PHP vs Go', icon: ScaleIcon },
        { href: '/language', label: 'Go Basics', icon: CodeIcon },
    ];

    const adminItems = [
        { href: '/admin/features', label: 'Feature Flags', icon: SlidersHorizontalIcon },
        { href: '/admin/users', label: 'Users', icon: UsersIcon },
    ];

    const activeToast = toast && toast !== dismissedToast ? toast : null;

    return (
        <TooltipProvider>
            <div className="flex min-h-screen bg-background text-foreground">
                <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:flex">
                    <div className="flex h-14 items-center gap-2.5 border-b border-sidebar-border px-4">
                        <Link
                            href={auth.user ? '/dashboard' : '/'}
                            className="flex items-center gap-2 font-semibold tracking-tight"
                        >
                            <span className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                                <AnchorIcon className="size-4" />
                            </span>
                            <span>Shipyard</span>
                        </Link>
                        <Badge variant="outline" className="ml-auto font-mono text-[10px]">
                            Go
                        </Badge>
                    </div>

                    <div className="flex flex-1 flex-col gap-5 overflow-y-auto p-3" scroll-region="true">
                        {auth.user && (
                            <form onSubmit={submitSearch} className="relative">
                                <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-3.5 text-muted-foreground" />
                                <Input
                                    value={searchText}
                                    onChange={(e) => setSearchText(e.target.value)}
                                    placeholder="Search tasks..."
                                    className="h-8 bg-background pl-8 text-xs"
                                />
                            </form>
                        )}

                        {auth.user && (
                            <nav className="flex flex-col gap-1">
                                <span className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    Workspace
                                </span>
                                {navItems.map((item) => {
                                    const active = url === item.href || url.startsWith(`${item.href}/`);
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            prefetch
                                            className={cn(
                                                'flex items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                                active
                                                    ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60 hover:text-sidebar-foreground',
                                            )}
                                        >
                                            <span className="flex items-center gap-2.5">
                                                <Icon className="size-4" />
                                                {item.label}
                                            </span>
                                            {item.badge !== undefined && (
                                                <Badge
                                                    variant="default"
                                                    className="h-5 min-w-5 justify-center px-1.5 text-[10px]"
                                                >
                                                    {item.badge}
                                                </Badge>
                                            )}
                                        </Link>
                                    );
                                })}
                            </nav>
                        )}

                        {auth.user && recent_projects && recent_projects.length > 0 && (
                            <div className="flex flex-col gap-1">
                                <span className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    Recent Projects
                                </span>
                                {recent_projects.map((rp) => (
                                    <Link
                                        key={rp.slug}
                                        href={`/projects/${rp.slug}`}
                                        prefetch
                                        cacheTags={['projects']}
                                        className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent/60"
                                    >
                                        <ProjectDot color={rp.color} />
                                        <span className="truncate">{rp.name}</span>
                                    </Link>
                                ))}
                            </div>
                        )}

                        <nav className="flex flex-col gap-1">
                            <span className="px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                Guided Tour
                            </span>
                            {learnItems.map((item) => {
                                const active = url === item.href;
                                const Icon = item.icon;
                                return (
                                    <Link
                                        key={item.href}
                                        href={item.href}
                                        prefetch
                                        className={cn(
                                            'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                            active
                                                ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                                : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
                                        )}
                                    >
                                        <Icon className="size-4" />
                                        {item.label}
                                    </Link>
                                );
                            })}
                        </nav>

                        {auth.is_admin && (
                            <nav className="flex flex-col gap-1">
                                <span className="flex items-center gap-1.5 px-2 pb-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                                    <ShieldCheckIcon className="size-3" />
                                    Admin
                                </span>
                                {adminItems.map((item) => {
                                    const active = url === item.href;
                                    const Icon = item.icon;
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={cn(
                                                'flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm transition-colors',
                                                active
                                                    ? 'bg-sidebar-accent font-medium text-sidebar-accent-foreground'
                                                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent/60',
                                            )}
                                        >
                                            <Icon className="size-4" />
                                            {item.label}
                                        </Link>
                                    );
                                })}
                            </nav>
                        )}
                    </div>

                    <div className="flex flex-col gap-3 border-t border-sidebar-border p-3">
                        {auth.user && (
                            <div className="flex items-center justify-between rounded-lg border border-border bg-background/70 px-2.5 py-2">
                                <label
                                    htmlFor="learning-mode-switch"
                                    className="flex cursor-pointer items-center gap-2 text-xs font-medium"
                                >
                                    <GraduationCapIcon className="size-4 text-amber-600 dark:text-amber-400" />
                                    Learning Mode
                                </label>
                                <Switch
                                    id="learning-mode-switch"
                                    checked={learningMode}
                                    onCheckedChange={(checked) => updatePreference({ learning_mode: checked })}
                                />
                            </div>
                        )}

                        {auth.user ? (
                            <div className="flex items-center justify-between gap-2">
                                <DropdownMenu>
                                    <DropdownMenuTrigger
                                        render={
                                            <button
                                                type="button"
                                                className="flex min-w-0 flex-1 items-center gap-2 rounded-md p-1 text-left hover:bg-sidebar-accent"
                                            />
                                        }
                                    >
                                        <Avatar className="size-7 shrink-0">
                                            {auth.user.avatar_url && (
                                                <AvatarImage src={auth.user.avatar_url} alt={auth.user.name} />
                                            )}
                                            <AvatarFallback className="text-xs">
                                                {userInitials(auth.user.name)}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-xs font-medium">{auth.user.name}</p>
                                            <p className="truncate text-[11px] text-muted-foreground">
                                                {auth.user.email}
                                            </p>
                                        </div>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="start" side="top" className="w-52">
                                        <DropdownMenuGroup>
                                            <DropdownMenuLabel>Account</DropdownMenuLabel>
                                            <DropdownMenuItem render={<Link href="/profile" />}>
                                                <SettingsIcon />
                                                Profile & API Token
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() =>
                                                    updatePreference({ theme: theme === 'dark' ? 'light' : 'dark' })
                                                }
                                            >
                                                {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
                                                Switch to {theme === 'dark' ? 'Light' : 'Dark'}
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuGroup>
                                            <DropdownMenuItem
                                                onClick={() => router.post('/logout')}
                                                variant="destructive"
                                            >
                                                <LogOutIcon />
                                                Log out
                                            </DropdownMenuItem>
                                        </DropdownMenuGroup>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>
                        ) : (
                            <div className="flex gap-2">
                                <Button variant="outline" size="sm" className="flex-1" render={<Link href="/login" />}>
                                    Log in
                                </Button>
                                <Button size="sm" className="flex-1" render={<Link href="/register" />}>
                                    Sign up
                                </Button>
                            </div>
                        )}
                    </div>
                </aside>

                <div className="flex min-w-0 flex-1 flex-col">
                    {features.maintenance_banner && (
                        <div className="flex items-center justify-center gap-2 bg-amber-500/15 px-4 py-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                            <AlertTriangleIcon className="size-3.5" />
                            Scheduled maintenance mode is active (global feature flag: maintenance_banner).
                        </div>
                    )}

                    <header className="sticky top-0 z-20 flex h-14 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-sm sm:px-6">
                        <div className="flex min-w-0 items-center gap-3">
                            <Link
                                href={auth.user ? '/dashboard' : '/'}
                                className="flex items-center gap-2 font-semibold md:hidden"
                            >
                                <AnchorIcon className="size-4" />
                                <span>Shipyard</span>
                            </Link>
                            {title && <h1 className="truncate text-base font-semibold tracking-tight">{title}</h1>}
                        </div>
                        <div className="flex items-center gap-2">{actions}</div>
                    </header>

                    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
                        {offline && (
                            <Alert variant="destructive">
                                <WifiOffIcon />
                                <AlertTitle>Connection issue</AlertTitle>
                                <AlertDescription>{offline}</AlertDescription>
                            </Alert>
                        )}

                        {status && (
                            <Alert>
                                <AlertDescription>{status}</AlertDescription>
                            </Alert>
                        )}

                        {activeToast && (
                            <Alert className="flex items-center justify-between">
                                <AlertDescription>{activeToast}</AlertDescription>
                                <Button variant="ghost" size="xs" onClick={() => setDismissedToast(activeToast)}>
                                    Dismiss
                                </Button>
                            </Alert>
                        )}

                        {children}
                    </main>

                    <footer className="mt-auto border-t border-border px-6 py-4 text-xs text-muted-foreground">
                        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
                            <span>Shipyard · Laravel for Go + Inertia v3 + Base UI</span>
                            <div className="flex items-center gap-4">
                                <Link href="/about" className="hover:text-foreground">
                                    About
                                </Link>
                                <Link href="/learn" className="hover:text-foreground">
                                    Learning Hub
                                </Link>
                                <Link href="/compare" className="hover:text-foreground">
                                    PHP vs Go
                                </Link>
                                <Link href="/language" className="hover:text-foreground">
                                    Go Basics
                                </Link>
                                <Separator orientation="vertical" className="h-3" />
                                <a href="/help" className="hover:text-foreground">
                                    Inertia v3 Docs
                                </a>
                            </div>
                        </div>
                    </footer>
                </div>
            </div>
        </TooltipProvider>
    );
}
