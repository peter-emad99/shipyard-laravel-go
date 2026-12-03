import { Link, usePage } from '@inertiajs/react';
import {
    AnchorIcon,
    ArrowRightIcon,
    BookOpenIcon,
    GraduationCapIcon,
    LayersIcon,
    RadioIcon,
    ScaleIcon,
    WorkflowIcon,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SharedProps } from '@/types/shipyard';

export default function Welcome({ laravelVersion }: { laravelVersion: string }) {
    const { auth } = usePage<SharedProps>().props;

    const highlights = [
        {
            icon: RadioIcon,
            title: 'Live Props & Reverb Presence',
            description:
                'Private and presence channels, throttled live reloads, and BroadcastProps pushing project stats directly into open tabs.',
        },
        {
            icon: WorkflowIcon,
            title: 'Durable Go Workflows',
            description:
                'Multi-day onboarding sleeps and parallel multi-reviewer task approvals with signed ResumeURL email links and webhook callbacks.',
        },
        {
            icon: LayersIcon,
            title: 'Queues, SSE & SQL Reports',
            description:
                'CSV export job chains with live Server-Sent Events progress, cursor-streamed JSON downloads, and recursive CTE SQL reports.',
        },
        {
            icon: GraduationCapIcon,
            title: 'Interactive Learning Mode',
            description:
                'Flip on Learning Mode in the sidebar to inspect the exact Go handlers, models, and line numbers powering every screen.',
        },
    ];

    return (
        <div className="min-h-screen bg-background text-foreground">
            <header className="border-b border-border bg-background/90 backdrop-blur-sm">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
                    <Link href="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                            <AnchorIcon className="size-4" />
                        </span>
                        <span className="text-base">Shipyard</span>
                        <Badge variant="outline" className="font-mono text-[10px]">
                            Laravel Go {laravelVersion}
                        </Badge>
                    </Link>

                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" render={<Link href="/learn" />}>
                            <BookOpenIcon data-icon="inline-start" />
                            Feature Matrix
                        </Button>
                        <Button variant="ghost" size="sm" render={<Link href="/compare" />}>
                            <ScaleIcon data-icon="inline-start" />
                            PHP vs Go
                        </Button>
                        {auth.user ? (
                            <Button size="sm" render={<Link href="/dashboard" />}>
                                Open Workspace
                                <ArrowRightIcon data-icon="inline-end" />
                            </Button>
                        ) : (
                            <>
                                <Button variant="outline" size="sm" render={<Link href="/login" />}>
                                    Log in
                                </Button>
                                <Button size="sm" render={<Link href="/register" />}>
                                    Get started
                                </Button>
                            </>
                        )}
                    </div>
                </div>
            </header>

            <main className="mx-auto flex max-w-6xl flex-col gap-16 px-4 py-16 sm:px-6 sm:py-24">
                <section className="mx-auto flex max-w-3xl flex-col items-center gap-6 text-center">
                    <Badge variant="secondary" className="gap-1.5 px-3 py-1 font-mono text-xs">
                        go.laravel.com@v0.1.0 · Inertia v3 · Base UI · SQLite
                    </Badge>
                    <h1 className="font-serif text-4xl font-normal tracking-tight sm:text-6xl">
                        A real-time team task tracker &amp; guided tour of Laravel for Go.
                    </h1>
                    <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                        Shipyard exercises nearly every package in Laravel for Go alongside Inertia v3—from typed
                        validation, policies, and SQLite migrations to Reverb presence channels, job chains, and durable
                        workflows.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                        <Button size="lg" render={<Link href={auth.user ? '/dashboard' : '/login'} />}>
                            {auth.user ? 'Go to Dashboard' : 'Sign in to Demo Workspace'}
                            <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                        <Button variant="outline" size="lg" render={<Link href="/learn" />}>
                            Explore Feature Matrix
                        </Button>
                        <Button variant="ghost" size="lg" render={<Link href="/language" />}>
                            Go for Laravel Devs
                        </Button>
                    </div>
                    {!auth.user && (
                        <p className="text-xs text-muted-foreground">
                            Demo accounts:{' '}
                            <code className="rounded bg-muted px-1.5 py-0.5 font-mono">test@example.com</code> (admin),{' '}
                            <code className="rounded bg-muted px-1.5 py-0.5 font-mono">abigail@example.com</code>,{' '}
                            <code className="rounded bg-muted px-1.5 py-0.5 font-mono">james@example.com</code> —
                            password <code className="rounded bg-muted px-1.5 py-0.5 font-mono">password</code>.
                        </p>
                    )}
                </section>

                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {highlights.map((item) => {
                        const Icon = item.icon;
                        return (
                            <Card key={item.title}>
                                <CardHeader>
                                    <div className="mb-1 flex size-9 items-center justify-center rounded-lg bg-muted text-foreground">
                                        <Icon className="size-4" />
                                    </div>
                                    <CardTitle className="text-base">{item.title}</CardTitle>
                                    <CardDescription>{item.description}</CardDescription>
                                </CardHeader>
                            </Card>
                        );
                    })}
                </section>

                <Card>
                    <CardHeader>
                        <CardTitle>Zero-config local stack</CardTitle>
                        <CardDescription>
                            Everything runs from a single Go binary, SQLite file, built-in Reverb WebSocket server, and
                            Vite Plus React frontend.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-3 text-sm sm:grid-cols-3">
                        <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
                            <span className="font-mono text-xs text-muted-foreground">Backend</span>
                            <span className="font-medium">Laravel for Go + SQLite</span>
                            <span className="text-xs text-muted-foreground">
                                Models, policies, queues, workflows, SSE, reports, console &amp; scheduler
                            </span>
                        </div>
                        <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
                            <span className="font-mono text-xs text-muted-foreground">Frontend</span>
                            <span className="font-medium">Inertia v3 + React 19 + Base UI</span>
                            <span className="text-xs text-muted-foreground">
                                Deferred, merge, live &amp; scroll props, useHttp, prefetch cache tags, SSR
                            </span>
                        </div>
                        <div className="flex flex-col gap-1 rounded-lg border border-border p-3">
                            <span className="font-mono text-xs text-muted-foreground">Real-Time</span>
                            <span className="font-medium">Built-in Reverb WebSockets</span>
                            <span className="text-xs text-muted-foreground">
                                Private &amp; presence channels, Echo hooks, BroadcastProps live updates
                            </span>
                        </div>
                    </CardContent>
                </Card>
            </main>
        </div>
    );
}
