import { Link, router } from '@inertiajs/react';
import { ArchiveIcon, FolderKanbanIcon, SearchIcon, UsersIcon } from 'lucide-react';
import { useState } from 'react';

import { LearnBadge } from '@/components/LearnBadge';
import { NewProjectDialog } from '@/components/NewProjectDialog';
import { ProjectDot } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppLayout } from '@/layouts/AppLayout';
import type { Project } from '@/types/shipyard';

interface Props {
    projects: Project[];
    filters: {
        search: string;
        archived: boolean;
    };
}

export default function ProjectsIndex({ projects, filters }: Props) {
    const [search, setSearch] = useState(filters.search);

    function applyFilters(next: { search?: string; archived?: boolean }) {
        router.get(
            '/projects',
            {
                search: next.search ?? search,
                archived: (next.archived ?? filters.archived) ? 'true' : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    return (
        <AppLayout
            title="Projects"
            actions={
                <div className="flex items-center gap-2">
                    <LearnBadge lessonId="project-policies" label="Policies & 423" />
                    <NewProjectDialog />
                </div>
            }
        >
            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs
                    value={filters.archived ? 'archived' : 'active'}
                    onValueChange={(val) => applyFilters({ archived: val === 'archived' })}
                >
                    <TabsList>
                        <TabsTrigger value="active">Active</TabsTrigger>
                        <TabsTrigger value="archived">Archived</TabsTrigger>
                    </TabsList>
                </Tabs>

                <form
                    onSubmit={(e) => {
                        e.preventDefault();
                        applyFilters({ search });
                    }}
                    className="relative w-full sm:w-64"
                >
                    <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Filter projects..."
                        className="pl-8"
                    />
                </form>
            </div>

            {projects.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>{filters.archived ? 'No archived projects' : 'No projects found'}</EmptyTitle>
                        <EmptyDescription>
                            {filters.archived
                                ? 'Projects you archive will appear here.'
                                : 'Create a new project to start organizing tasks with your team.'}
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {projects.map((project) => (
                        <Link
                            key={project.id}
                            href={`/projects/${project.slug}`}
                            prefetch
                            cacheTags={['projects']}
                            className="group block"
                        >
                            <Card className="flex h-full flex-col transition-colors group-hover:border-foreground/30">
                                <CardHeader>
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-2">
                                            <ProjectDot color={project.color} />
                                            <CardTitle className="truncate text-base">{project.name}</CardTitle>
                                        </div>
                                        {project.archived_at && (
                                            <Badge variant="outline" className="gap-1">
                                                <ArchiveIcon className="size-3" />
                                                Archived
                                            </Badge>
                                        )}
                                    </div>
                                    <CardDescription className="line-clamp-2">
                                        {project.description || 'No description yet.'}
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="flex-1 text-xs text-muted-foreground">
                                    {project.latest_task ? (
                                        <p className="truncate">
                                            Latest: <span className="text-foreground">{project.latest_task.title}</span>
                                        </p>
                                    ) : (
                                        <p>No tasks yet</p>
                                    )}
                                </CardContent>
                                <CardFooter className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1.5">
                                        <FolderKanbanIcon className="size-3.5" />
                                        {project.open_tasks_count ?? 0} open / {project.tasks_count ?? 0} total
                                    </span>
                                    <span className="flex items-center gap-1">
                                        <UsersIcon className="size-3.5" />
                                        {project.members_count ?? 0}
                                    </span>
                                </CardFooter>
                            </Card>
                        </Link>
                    ))}
                </div>
            )}
        </AppLayout>
    );
}
