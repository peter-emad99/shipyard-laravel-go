import { Link, router } from '@inertiajs/react';
import { SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { PriorityBadge, ProjectDot, StatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { AppLayout } from '@/layouts/AppLayout';
import type { Project, Task } from '@/types/shipyard';

interface Props {
    query: string;
    tasks: Task[];
    projects: Project[];
}

export default function SearchIndex({ query, tasks, projects }: Props) {
    const [term, setTerm] = useState(query);

    function submit(e: React.FormEvent) {
        e.preventDefault();
        router.get('/search', { q: term }, { preserveState: true, replace: true });
    }

    return (
        <AppLayout title="Search">
            <form onSubmit={submit} className="flex max-w-xl gap-2">
                <div className="relative flex-1">
                    <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                    <Input
                        value={term}
                        onChange={(e) => setTerm(e.target.value)}
                        placeholder="Search tasks and projects..."
                        className="pl-8"
                    />
                </div>
                <Button type="submit">Search</Button>
            </form>

            {query === '' ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>Search Shipyard</EmptyTitle>
                        <EmptyDescription>
                            Enter a keyword to query <code className="font-mono">search.Query[models.Task]</code> and
                            project names across your workspace.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <div className="grid gap-6 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base">Tasks ({tasks.length})</CardTitle>
                            <CardDescription>Matched via Go search.Query[models.Task].</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {tasks.length === 0 ? (
                                <p className="text-xs text-muted-foreground">No tasks matched &quot;{query}&quot;.</p>
                            ) : (
                                <div className="flex flex-col divide-y divide-border">
                                    {tasks.map((task) => (
                                        <Link
                                            key={task.id}
                                            href={`/tasks/${task.id}`}
                                            className="flex items-center justify-between gap-2 py-2.5 text-sm hover:bg-muted/40"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">{task.title}</p>
                                                <p className="truncate text-xs text-muted-foreground">
                                                    {task.project?.name}
                                                </p>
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
                        <CardHeader>
                            <CardTitle className="text-base">Projects ({projects.length})</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {projects.length === 0 ? (
                                <p className="text-xs text-muted-foreground">
                                    No projects matched &quot;{query}&quot;.
                                </p>
                            ) : (
                                <div className="flex flex-col gap-2">
                                    {projects.map((p) => (
                                        <Link
                                            key={p.id}
                                            href={`/projects/${p.slug}`}
                                            className="flex items-center justify-between rounded-md border border-border p-2.5 text-sm hover:bg-muted/40"
                                        >
                                            <span className="flex items-center gap-2 font-medium">
                                                <ProjectDot color={p.color} />
                                                {p.name}
                                            </span>
                                            <span className="text-xs text-muted-foreground">
                                                {p.open_tasks_count ?? 0} open
                                            </span>
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
            )}
        </AppLayout>
    );
}
