import { Link, router } from '@inertiajs/react';
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { PriorityBadge, ProjectDot, StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppLayout } from '@/layouts/AppLayout';
import type { Paginator, Task } from '@/types/shipyard';

interface Props {
    tasks: Paginator<Task>;
    filters: {
        q: string;
        status: string;
        priority: string;
        scope: string;
    };
}

export default function TasksIndex({ tasks, filters }: Props) {
    const [q, setQ] = useState(filters.q);

    function apply(patch: Partial<Props['filters']>) {
        const next = { ...filters, ...patch };
        router.get(
            '/tasks',
            {
                scope: next.scope || undefined,
                status: next.status || undefined,
                priority: next.priority || undefined,
                q: next.q || undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout title="Tasks">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs value={filters.scope || 'assigned'} onValueChange={(v) => apply({ scope: v })}>
                    <TabsList>
                        <TabsTrigger value="assigned">Assigned to me</TabsTrigger>
                        <TabsTrigger value="created">Created by me</TabsTrigger>
                        <TabsTrigger value="all">All workspace</TabsTrigger>
                    </TabsList>
                </Tabs>

                <div className="flex flex-wrap items-center gap-2">
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            apply({ q });
                        }}
                        className="relative"
                    >
                        <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                        <Input
                            value={q}
                            onChange={(e) => setQ(e.target.value)}
                            placeholder="Search tasks..."
                            className="w-48 pl-8"
                        />
                    </form>

                    <Select
                        value={filters.status || 'all'}
                        onValueChange={(v) => apply({ status: v === 'all' ? '' : (v ?? '') })}
                    >
                        <SelectTrigger size="sm" className="w-32">
                            <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectItem value="all">All statuses</SelectItem>
                                <SelectItem value="todo">To do</SelectItem>
                                <SelectItem value="in_progress">In progress</SelectItem>
                                <SelectItem value="review">In review</SelectItem>
                                <SelectItem value="done">Done</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>

                    <Select
                        value={filters.priority || 'all'}
                        onValueChange={(v) => apply({ priority: v === 'all' ? '' : (v ?? '') })}
                    >
                        <SelectTrigger size="sm" className="w-32">
                            <SelectValue placeholder="Priority" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectGroup>
                                <SelectItem value="all">All priorities</SelectItem>
                                <SelectItem value="low">Low</SelectItem>
                                <SelectItem value="medium">Medium</SelectItem>
                                <SelectItem value="high">High</SelectItem>
                                <SelectItem value="urgent">Urgent</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {tasks.data.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>No matching tasks</EmptyTitle>
                        <EmptyDescription>Try widening your scope, status, or search filter.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <Card>
                    <CardContent className="p-0">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Task</TableHead>
                                    <TableHead>Project</TableHead>
                                    <TableHead>Assignee</TableHead>
                                    <TableHead>Priority</TableHead>
                                    <TableHead>Status</TableHead>
                                    <TableHead className="text-right">Due</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {tasks.data.map((task) => (
                                    <TableRow key={task.id}>
                                        <TableCell className="font-medium">
                                            <Link href={`/tasks/${task.id}`} prefetch className="hover:underline">
                                                {task.title}
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            {task.project && (
                                                <Link
                                                    href={`/projects/${task.project.slug}`}
                                                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                                                >
                                                    <ProjectDot color={task.project.color} />
                                                    {task.project.name}
                                                </Link>
                                            )}
                                        </TableCell>
                                        <TableCell className="text-xs text-muted-foreground">
                                            {task.assignee?.name ?? 'Unassigned'}
                                        </TableCell>
                                        <TableCell>
                                            <PriorityBadge priority={task.priority} />
                                        </TableCell>
                                        <TableCell>
                                            <StatusBadge status={task.status} />
                                        </TableCell>
                                        <TableCell className="text-right font-mono text-xs text-muted-foreground">
                                            {task.due_on ?? '—'}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            )}

            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                    Page {tasks.current_page} of {tasks.last_page} ({tasks.total} total)
                </span>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!tasks.prev_page_url}
                        onClick={() => tasks.prev_page_url && router.get(tasks.prev_page_url)}
                    >
                        <ChevronLeftIcon data-icon="inline-start" />
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!tasks.next_page_url}
                        onClick={() => tasks.next_page_url && router.get(tasks.next_page_url)}
                    >
                        Next
                        <ChevronRightIcon data-icon="inline-end" />
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
