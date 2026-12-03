import { Deferred, Link, usePoll } from '@inertiajs/react';
import {
    ActivityIcon,
    AlertCircleIcon,
    ArrowRightIcon,
    CalendarClockIcon,
    CheckCircle2Icon,
    FolderKanbanIcon,
    LightbulbIcon,
    RadioIcon,
} from 'lucide-react';
import { useState } from 'react';

import { LearnBadge } from '@/components/LearnBadge';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { PriorityBadge, ProjectDot, StatusBadge } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { AppLayout } from '@/layouts/AppLayout';
import type { Activity, Task } from '@/types/shipyard';

interface DashboardStats {
    projects: number;
    open: number;
    overdue: number;
    done_this_week: number;
}

interface DashboardInsights {
    by_status: { status: string; count: number }[];
    busiest: { id: number; name: string; slug: string; color: string; open_tasks: number }[];
}

interface Pulse {
    server_time: string;
    pending_jobs: number;
    running_jobs: number;
}

interface Tip {
    title: string;
    body: string;
    href: string;
}

interface Props {
    stats: DashboardStats;
    due_soon: Task[];
    activity?: Activity[];
    insights?: DashboardInsights;
    pulse: Pulse;
    tips: Tip[];
}

export default function Dashboard({ stats, due_soon, activity, insights, pulse, tips }: Props) {
    const [polling, setPolling] = useState(false);
    const { start, stop } = usePoll(5000, { only: ['pulse'] }, { autoStart: false });

    function togglePulse() {
        if (polling) {
            stop();
            setPolling(false);
        } else {
            start();
            setPolling(true);
        }
    }

    const kpis = [
        { label: 'Active Projects', value: stats.projects, icon: FolderKanbanIcon },
        { label: 'Assigned Open', value: stats.open, icon: CalendarClockIcon },
        { label: 'Overdue', value: stats.overdue, icon: AlertCircleIcon },
        { label: 'Done This Week', value: stats.done_this_week, icon: CheckCircle2Icon },
    ];

    return (
        <AppLayout
            title="Dashboard"
            actions={
                <div className="flex items-center gap-2">
                    <LearnBadge lessonId="dashboard-cache" label="Cache & Concurrency" />
                    <Button variant="outline" size="sm" onClick={togglePulse}>
                        <RadioIcon data-icon="inline-start" className={polling ? 'text-emerald-500' : undefined} />
                        {polling ? 'Live pulse on' : 'Poll pulse'}
                    </Button>
                    <NewProjectDialog />
                </div>
            }
        >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {kpis.map((kpi) => {
                    const Icon = kpi.icon;
                    return (
                        <Card key={kpi.label}>
                            <CardHeader className="flex flex-row items-center justify-between pb-2">
                                <CardDescription>{kpi.label}</CardDescription>
                                <Icon className="size-4 text-muted-foreground" />
                            </CardHeader>
                            <CardContent>
                                <p className="text-3xl font-semibold tracking-tight">{kpi.value}</p>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle>Due soon</CardTitle>
                            <CardDescription>Your next open tasks ordered by due date.</CardDescription>
                        </div>
                        <Button variant="ghost" size="sm" render={<Link href="/tasks" />}>
                            All tasks
                            <ArrowRightIcon data-icon="inline-end" />
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {due_soon.length === 0 ? (
                            <Empty>
                                <EmptyHeader>
                                    <EmptyTitle>All caught up</EmptyTitle>
                                    <EmptyDescription>You have no open tasks assigned right now.</EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        ) : (
                            <div className="flex flex-col divide-y divide-border">
                                {due_soon.map((task) => (
                                    <Link
                                        key={task.id}
                                        href={`/tasks/${task.id}`}
                                        prefetch
                                        className="flex items-center justify-between gap-3 py-2.5 transition-colors hover:bg-muted/40"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{task.title}</p>
                                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                                {task.project && (
                                                    <span className="flex items-center gap-1.5">
                                                        <ProjectDot color={task.project.color} />
                                                        {task.project.name}
                                                    </span>
                                                )}
                                                {task.due_on && <span>Due {task.due_on}</span>}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <PriorityBadge priority={task.priority} />
                                            <StatusBadge status={task.status} />
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                Insights
                                <LearnBadge lessonId="dashboard-insights" label="Deferred + Flag" />
                            </CardTitle>
                            <CardDescription>Gated by feature flag &amp; deferred with Rescue().</CardDescription>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Deferred
                            data="insights"
                            fallback={
                                <div className="flex flex-col gap-3">
                                    <Skeleton className="h-5 w-full" />
                                    <Skeleton className="h-5 w-4/5" />
                                    <Skeleton className="h-5 w-3/4" />
                                </div>
                            }
                        >
                            {insights ? (
                                <div className="flex flex-col gap-4">
                                    <div className="flex flex-col gap-2">
                                        <p className="text-xs font-medium text-muted-foreground">Tasks by status</p>
                                        <div className="grid grid-cols-2 gap-2">
                                            {insights.by_status.map((row) => (
                                                <div
                                                    key={row.status}
                                                    className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-xs"
                                                >
                                                    <span className="capitalize text-muted-foreground">
                                                        {row.status.replace('_', ' ')}
                                                    </span>
                                                    <span className="font-mono font-semibold">{row.count}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    <div className="flex flex-col gap-2">
                                        <p className="text-xs font-medium text-muted-foreground">Busiest projects</p>
                                        {insights.busiest.map((proj) => (
                                            <Link
                                                key={proj.id}
                                                href={`/projects/${proj.slug}`}
                                                prefetch
                                                className="flex items-center justify-between rounded-md border border-border px-2.5 py-1.5 text-xs hover:bg-muted/50"
                                            >
                                                <span className="flex items-center gap-2 truncate">
                                                    <ProjectDot color={proj.color} />
                                                    <span className="truncate font-medium">{proj.name}</span>
                                                </span>
                                                <Badge variant="secondary">{proj.open_tasks} open</Badge>
                                            </Link>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <p className="text-xs text-muted-foreground">
                                    Insights are turned off for your account. Enable{' '}
                                    <code className="font-mono">dashboard_insights</code> in Admin → Feature Flags.
                                </p>
                            )}
                        </Deferred>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-3">
                <Card className="lg:col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ActivityIcon className="size-4" />
                            Recent Activity
                        </CardTitle>
                        <CardDescription>
                            Loaded asynchronously via deferred prop group &quot;feed&quot;.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred
                            data="activity"
                            fallback={
                                <div className="flex flex-col gap-2.5">
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-5/6" />
                                    <Skeleton className="h-4 w-2/3" />
                                </div>
                            }
                        >
                            {activity && activity.length > 0 ? (
                                <ul className="flex flex-col gap-2.5 text-sm">
                                    {activity.map((item) => (
                                        <li key={item.id} className="flex items-baseline justify-between gap-3">
                                            <span className="min-w-0 truncate">
                                                <span className="font-medium">{item.user?.name ?? 'System'}</span>{' '}
                                                <span className="text-muted-foreground">{item.description}</span>
                                            </span>
                                            <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                                                {new Date(item.created_at).toLocaleDateString()}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-muted-foreground">No recent activity yet.</p>
                            )}
                        </Deferred>
                    </CardContent>
                </Card>

                <div className="flex flex-col gap-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Queue &amp; Server Pulse</CardTitle>
                            <CardDescription className="font-mono text-[11px]">{pulse.server_time}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex gap-3 text-xs">
                            <Badge variant="outline">Pending jobs: {pulse.pending_jobs}</Badge>
                            <Badge variant="outline">Running: {pulse.running_jobs}</Badge>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="pb-2">
                            <CardTitle className="flex items-center gap-2 text-sm">
                                <LightbulbIcon className="size-4 text-amber-500" />
                                Guided Tour Tips
                            </CardTitle>
                            <CardDescription>Cached once per day via inertia.Once().</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-2.5">
                            {tips.map((tip) => (
                                <Link
                                    key={tip.title}
                                    href={tip.href}
                                    className="flex flex-col gap-0.5 rounded-md border border-border p-2.5 text-xs transition-colors hover:bg-muted/50"
                                >
                                    <span className="font-medium">{tip.title}</span>
                                    <span className="text-muted-foreground">{tip.body}</span>
                                </Link>
                            ))}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
