import { Deferred, Link } from '@inertiajs/react';

import { LearnBadge } from '@/components/LearnBadge';
import { SimpleBarChart } from '@/components/SimpleBarChart';
import { PriorityBadge, ProjectDot } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/AppLayout';
import type {
    AttentionItem,
    LatestProjectActivity,
    LeaderboardEntry,
    ThroughputPoint,
    TrendPoint,
    WorkloadPoint,
} from '@/types/shipyard';

interface Props {
    daily_throughput?: ThroughputPoint[];
    trend?: TrendPoint[];
    workload?: WorkloadPoint[];
    leaderboard?: LeaderboardEntry[];
    needs_attention?: AttentionItem[];
    latest_activity?: LatestProjectActivity[];
}

export default function ReportsIndex({
    daily_throughput,
    trend,
    workload,
    leaderboard,
    needs_attention,
    latest_activity,
}: Props) {
    return (
        <AppLayout title="Reports" actions={<LearnBadge lessonId="reports-sql" label="CTEs & Window Fns" />}>
            <div className="grid gap-6 lg:grid-cols-3">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">14-Day Throughput</CardTitle>
                        <CardDescription>Daily completions &amp; SUM() OVER running total.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred data="daily_throughput" fallback={<Skeleton className="h-44 w-full" />}>
                            <SimpleBarChart
                                data={(daily_throughput ?? []).map((p) => ({
                                    label: p.day.slice(5),
                                    value: p.completed,
                                }))}
                                primaryLabel="Completed"
                            />
                        </Deferred>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">30-Day Snapshot Trend</CardTitle>
                        <CardDescription>Open vs Done from nightly project_snapshots.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred data="trend" fallback={<Skeleton className="h-44 w-full" />}>
                            <SimpleBarChart
                                data={(trend ?? []).map((p) => ({
                                    label: p.day.slice(5),
                                    value: p.done_tasks,
                                    secondary: p.open_tasks,
                                }))}
                                primaryLabel="Done"
                                secondaryLabel="Open"
                            />
                        </Deferred>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Upcoming 14-Day Workload</CardTitle>
                        <CardDescription>Generated via WITH RECURSIVE calendar CTE.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred data="workload" fallback={<Skeleton className="h-44 w-full" />}>
                            <SimpleBarChart
                                data={(workload ?? []).map((p) => ({
                                    label: p.day.slice(5),
                                    value: p.due,
                                }))}
                                primaryLabel="Due"
                            />
                        </Deferred>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">30-Day Leaderboard</CardTitle>
                        <CardDescription>Ranked with SQL RANK() OVER (ORDER BY completed DESC).</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred data="leaderboard" fallback={<Skeleton className="h-40 w-full" />}>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-12">#</TableHead>
                                        <TableHead>Teammate</TableHead>
                                        <TableHead className="text-right">Completed</TableHead>
                                        <TableHead className="text-right">Open</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {(leaderboard ?? []).map((row) => (
                                        <TableRow key={row.user_id}>
                                            <TableCell className="font-mono">{row.position}</TableCell>
                                            <TableCell className="font-medium">{row.name}</TableCell>
                                            <TableCell className="text-right font-mono">{row.completed}</TableCell>
                                            <TableCell className="text-right font-mono text-muted-foreground">
                                                {row.open}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </Deferred>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-base">Needs Attention</CardTitle>
                        <CardDescription>Overdue + stale in-progress tasks combined with UNION ALL.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Deferred data="needs_attention" fallback={<Skeleton className="h-40 w-full" />}>
                            <div className="flex flex-col divide-y divide-border">
                                {(needs_attention ?? []).map((item) => (
                                    <Link
                                        key={`${item.reason}-${item.task_id}`}
                                        href={`/tasks/${item.task_id}`}
                                        className="flex items-center justify-between gap-2 py-2.5 text-sm hover:bg-muted/40"
                                    >
                                        <div className="min-w-0">
                                            <p className="truncate font-medium">{item.title}</p>
                                            <p className="text-xs text-muted-foreground">
                                                {item.project_name}
                                                {item.due_on ? ` · Due ${item.due_on}` : ''}
                                            </p>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-1.5">
                                            <PriorityBadge priority={item.priority} />
                                            <Badge variant={item.reason === 'overdue' ? 'destructive' : 'outline'}>
                                                {item.reason}
                                            </Badge>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        </Deferred>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle className="text-base">Latest Activity per Project</CardTitle>
                    <CardDescription>Polymorphic project + task activities aggregated by MAX(id).</CardDescription>
                </CardHeader>
                <CardContent>
                    <Deferred data="latest_activity" fallback={<Skeleton className="h-32 w-full" />}>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {(latest_activity ?? []).map((item) => (
                                <Link
                                    key={item.project_id}
                                    href={`/projects/${item.project_slug}`}
                                    className="flex flex-col gap-1 rounded-lg border border-border p-3 text-xs hover:bg-muted/40"
                                >
                                    <span className="flex items-center gap-2 font-medium text-foreground">
                                        <ProjectDot color={item.color} />
                                        {item.project_name}
                                    </span>
                                    <span className="line-clamp-2 text-muted-foreground">
                                        {item.actor_name ? `${item.actor_name} ` : ''}
                                        {item.description ?? 'No activity recorded yet.'}
                                    </span>
                                </Link>
                            ))}
                        </div>
                    </Deferred>
                </CardContent>
            </Card>
        </AppLayout>
    );
}
