import { Deferred, Form, Link, router, usePage, useProp, WhenVisible } from '@inertiajs/react';
import { useEchoPresence } from '@laravel/echo-react';
import {
    ArchiveIcon,
    ArchiveRestoreIcon,
    CheckCircle2Icon,
    CircleIcon,
    DownloadIcon,
    FileSpreadsheetIcon,
    KanbanIcon,
    ListIcon,
    PlusIcon,
    SettingsIcon,
    Trash2Icon,
    UserPlusIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { LearnBadge } from '@/components/LearnBadge';
import { PriorityBadge, ProjectDot, RoleBadge, StatusBadge, userInitials } from '@/components/StatusBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { AppLayout } from '@/layouts/AppLayout';
import type {
    Activity,
    MemberRole,
    Project,
    ProjectMember,
    ProjectStats,
    SharedProps,
    Task,
    TaskStatus,
    UserSummary,
} from '@/types/shipyard';

interface ExportProgressEvent {
    state: 'writing' | 'emailing' | 'done' | 'failed';
    percent?: number;
    error?: string;
}

interface Props {
    view: 'list' | 'board';
    role: MemberRole;
    can: {
        update: boolean;
        manage: boolean;
    };
    filters: {
        status: string;
        priority: string;
        search: string;
    };
    project: Project;
    members: ProjectMember[];
    tasks: Task[];
    stats?: ProjectStats;
    activity?: Activity[];
}

const COLUMNS: { status: TaskStatus; label: string }[] = [
    { status: 'todo', label: 'To do' },
    { status: 'in_progress', label: 'In progress' },
    { status: 'review', label: 'In review' },
    { status: 'done', label: 'Done' },
];

function PresenceViewers({ projectId }: { projectId: number }) {
    const [viewers, setViewers] = useState<UserSummary[]>([]);

    useEchoPresence<UserSummary>(`projects.${projectId}.viewers`, [], undefined, [projectId]);

    useEffect(() => {
        // Presence list gracefully stays empty when Reverb isn't running locally.
        return () => setViewers([]);
    }, [projectId]);

    if (viewers.length === 0) return null;

    return (
        <div className="flex items-center -space-x-1.5">
            {viewers.map((v) => (
                <Avatar key={v.id} className="size-6 ring-2 ring-background">
                    {v.avatar_url && <AvatarImage src={v.avatar_url} alt={v.name} />}
                    <AvatarFallback className="text-[10px]">{userInitials(v.name)}</AvatarFallback>
                </Avatar>
            ))}
        </div>
    );
}

export default function ProjectShow({ view, role, can, filters, project, members, tasks, activity }: Props) {
    const { features } = usePage<SharedProps>().props;
    const statsProp = useProp<ProjectStats>('stats');
    const stats = statsProp.value;

    const [optimisticDone, setOptimisticDone] = useState<Record<number, boolean>>({});
    const [exportState, setExportState] = useState<ExportProgressEvent | null>(null);
    const [newPriority, setNewPriority] = useState('medium');
    const [inviteRole, setInviteRole] = useState('editor');

    function startExportStream() {
        setExportState({ state: 'writing', percent: 0 });
        router.post(
            `/projects/${project.slug}/export`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    const source = new EventSource(`/projects/${project.slug}/export`);
                    source.addEventListener('progress', (event) => {
                        try {
                            const data = JSON.parse((event as MessageEvent).data) as ExportProgressEvent;
                            setExportState(data);
                            if (data.state === 'done' || data.state === 'failed') {
                                source.close();
                            }
                        } catch {
                            source.close();
                        }
                    });
                    source.onerror = () => {
                        source.close();
                    };
                },
            },
        );
    }

    function toggleTaskCompletion(task: Task) {
        const currentlyDone = optimisticDone[task.id] ?? task.status === 'done';
        const nextDone = !currentlyDone;
        setOptimisticDone((prev) => ({ ...prev, [task.id]: nextDone }));

        const onFinish = () => {
            setOptimisticDone((prev) => {
                const copy = { ...prev };
                delete copy[task.id];
                return copy;
            });
        };

        if (nextDone) {
            router.post(`/tasks/${task.id}/completion`, {}, { preserveScroll: true, onFinish });
        } else {
            router.delete(`/tasks/${task.id}/completion`, { preserveScroll: true, onFinish });
        }
    }

    function moveTaskStatus(task: Task, status: TaskStatus) {
        router.patch(`/tasks/${task.id}`, { status }, { preserveScroll: true });
    }

    return (
        <AppLayout
            title={project.name}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    {typeof window !== 'undefined' && <PresenceViewers projectId={project.id} />}
                    <LearnBadge lessonId="project-live" label="Live Props & Presence" />
                    <LearnBadge lessonId="project-exports" label="SSE & Chains" />

                    <div className="flex items-center rounded-lg border border-border p-0.5">
                        <Button
                            variant={view === 'list' ? 'secondary' : 'ghost'}
                            size="xs"
                            render={<Link href={`/projects/${project.slug}`} />}
                        >
                            <ListIcon data-icon="inline-start" />
                            List
                        </Button>
                        {features.kanban_board && (
                            <Button
                                variant={view === 'board' ? 'secondary' : 'ghost'}
                                size="xs"
                                render={<Link href={`/projects/${project.slug}/board`} />}
                            >
                                <KanbanIcon data-icon="inline-start" />
                                Board
                            </Button>
                        )}
                    </div>

                    <Button variant="outline" size="sm" onClick={startExportStream}>
                        <FileSpreadsheetIcon data-icon="inline-start" />
                        Export CSV
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        render={<a href={`/projects/${project.slug}/tasks`} download />}
                    >
                        <DownloadIcon data-icon="inline-start" />
                        JSON
                    </Button>

                    {can.manage && (
                        <>
                            {project.archived_at ? (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.delete(`/projects/${project.slug}/archive`)}
                                >
                                    <ArchiveRestoreIcon data-icon="inline-start" />
                                    Restore
                                </Button>
                            ) : (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.post(`/projects/${project.slug}/archive`)}
                                >
                                    <ArchiveIcon data-icon="inline-start" />
                                    Archive
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                render={<Link href={`/projects/${project.slug}/edit`} />}
                            >
                                <SettingsIcon />
                                <span className="sr-only">Project settings</span>
                            </Button>
                        </>
                    )}
                </div>
            }
        >
            {project.archived_at && (
                <Alert>
                    <ArchiveIcon />
                    <AlertDescription>
                        This project is archived. Mutations return HTTP 423 Locked until restored.
                    </AlertDescription>
                </Alert>
            )}

            {exportState && (
                <Card>
                    <CardContent className="flex flex-col gap-2 py-3">
                        <div className="flex items-center justify-between text-xs">
                            <span className="font-medium capitalize">
                                CSV Export ({exportState.state}){exportState.error ? `: ${exportState.error}` : ''}
                            </span>
                            <span className="font-mono text-muted-foreground">{exportState.percent ?? 0}%</span>
                        </div>
                        <Progress value={exportState.percent ?? 0} />
                    </CardContent>
                </Card>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2.5">
                    <ProjectDot color={project.color} className="size-3" />
                    <p className="text-sm text-muted-foreground">{project.description || 'No project description.'}</p>
                </div>
                <div className="flex items-center gap-2">
                    <RoleBadge role={role} />
                    {features.kanban_board && <LearnBadge lessonId="kanban-flag" label="Kanban Flag" />}
                </div>
            </div>

            <Deferred
                data="stats"
                fallback={
                    <div className="grid gap-3 sm:grid-cols-4">
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                        <Skeleton className="h-20 w-full" />
                    </div>
                }
            >
                {stats && (
                    <div className="grid gap-3 sm:grid-cols-4">
                        <Card>
                            <CardHeader className="pb-1">
                                <CardDescription>Total tasks</CardDescription>
                                <CardTitle className="text-2xl">{stats.total}</CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-1">
                                <CardDescription>Completed</CardDescription>
                                <CardTitle className="text-2xl">{stats.done}</CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-1">
                                <CardDescription>Overdue</CardDescription>
                                <CardTitle className="text-2xl">{stats.overdue}</CardTitle>
                            </CardHeader>
                        </Card>
                        <Card>
                            <CardHeader className="pb-1">
                                <CardDescription>Progress ({stats.progress}%)</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Progress value={stats.progress} />
                            </CardContent>
                        </Card>
                    </div>
                )}
            </Deferred>

            {can.update && (
                <Card>
                    <CardContent className="pt-4">
                        <Form
                            action={`/projects/${project.slug}/tasks`}
                            method="post"
                            resetOnSuccess
                            disableWhileProcessing
                            options={{ preserveScroll: true }}
                        >
                            {({ errors, processing }) => (
                                <div className="flex flex-wrap items-end gap-2">
                                    <input type="hidden" name="priority" value={newPriority} />
                                    <div className="min-w-52 flex-1">
                                        <Field data-invalid={Boolean(errors.title)}>
                                            <FieldLabel htmlFor="inline-task-title" className="sr-only">
                                                New task title
                                            </FieldLabel>
                                            <Input
                                                id="inline-task-title"
                                                name="title"
                                                placeholder="Add a task to this project..."
                                                required
                                                aria-invalid={Boolean(errors.title)}
                                            />
                                            {errors.title && <FieldError>{errors.title}</FieldError>}
                                        </Field>
                                    </div>
                                    <Select value={newPriority} onValueChange={(v) => v && setNewPriority(v)}>
                                        <SelectTrigger className="w-32">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                <SelectItem value="low">Low</SelectItem>
                                                <SelectItem value="medium">Medium</SelectItem>
                                                <SelectItem value="high">High</SelectItem>
                                                <SelectItem value="urgent">Urgent</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    <Button type="submit" disabled={processing}>
                                        {processing ? (
                                            <Spinner data-icon="inline-start" />
                                        ) : (
                                            <PlusIcon data-icon="inline-start" />
                                        )}
                                        Add task
                                    </Button>
                                </div>
                            )}
                        </Form>
                    </CardContent>
                </Card>
            )}

            {view === 'board' ? (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    {COLUMNS.map((col) => {
                        const colTasks = tasks.filter((t) => t.status === col.status);
                        return (
                            <Card key={col.status} className="flex flex-col bg-muted/25">
                                <CardHeader className="flex flex-row items-center justify-between pb-2">
                                    <CardTitle className="text-sm">{col.label}</CardTitle>
                                    <Badge variant="outline">{colTasks.length}</Badge>
                                </CardHeader>
                                <CardContent className="flex flex-col gap-2.5">
                                    {colTasks.map((task) => (
                                        <Card key={task.id} className="bg-background">
                                            <CardContent className="flex flex-col gap-2 p-3">
                                                <Link
                                                    href={`/tasks/${task.id}`}
                                                    prefetch
                                                    className="text-sm font-medium hover:underline"
                                                >
                                                    {task.title}
                                                </Link>
                                                <div className="flex flex-wrap items-center justify-between gap-1.5">
                                                    <PriorityBadge priority={task.priority} />
                                                    {task.due_on && (
                                                        <span className="font-mono text-[11px] text-muted-foreground">
                                                            {task.due_on}
                                                        </span>
                                                    )}
                                                </div>
                                                {can.update && (
                                                    <Select
                                                        value={task.status}
                                                        onValueChange={(v) =>
                                                            v && moveTaskStatus(task, v as TaskStatus)
                                                        }
                                                    >
                                                        <SelectTrigger size="sm" className="w-full">
                                                            <SelectValue />
                                                        </SelectTrigger>
                                                        <SelectContent>
                                                            <SelectGroup>
                                                                {COLUMNS.map((opt) => (
                                                                    <SelectItem key={opt.status} value={opt.status}>
                                                                        Move to {opt.label}
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectGroup>
                                                        </SelectContent>
                                                    </Select>
                                                )}
                                            </CardContent>
                                        </Card>
                                    ))}
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            ) : (
                <Card>
                    <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
                        <div>
                            <CardTitle>Tasks ({tasks.length})</CardTitle>
                            <CardDescription>Click a circle for an optimistic completion toggle.</CardDescription>
                        </div>
                        <div className="flex items-center gap-2">
                            <Select
                                value={filters.status || 'all'}
                                onValueChange={(v) =>
                                    router.get(
                                        `/projects/${project.slug}`,
                                        {
                                            status: v === 'all' ? undefined : v,
                                            priority: filters.priority || undefined,
                                        },
                                        { preserveState: true, replace: true },
                                    )
                                }
                            >
                                <SelectTrigger size="sm" className="w-32">
                                    <SelectValue placeholder="All statuses" />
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
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="flex flex-col divide-y divide-border">
                            {tasks.map((task) => {
                                const isDone = optimisticDone[task.id] ?? task.status === 'done';
                                return (
                                    <div key={task.id} className="flex items-center justify-between gap-3 py-2.5">
                                        <div className="flex min-w-0 flex-1 items-center gap-3">
                                            <button
                                                type="button"
                                                disabled={!can.update}
                                                onClick={() => toggleTaskCompletion(task)}
                                                className="text-muted-foreground hover:text-foreground disabled:opacity-40"
                                                aria-label={isDone ? 'Reopen task' : 'Complete task'}
                                            >
                                                {isDone ? (
                                                    <CheckCircle2Icon className="size-4 text-emerald-600 dark:text-emerald-400" />
                                                ) : (
                                                    <CircleIcon className="size-4" />
                                                )}
                                            </button>
                                            <Link
                                                href={`/tasks/${task.id}`}
                                                prefetch
                                                className={`truncate text-sm font-medium hover:underline ${
                                                    isDone ? 'line-through text-muted-foreground' : ''
                                                }`}
                                            >
                                                {task.title}
                                            </Link>
                                        </div>
                                        <div className="flex shrink-0 items-center gap-2">
                                            {task.assignee && (
                                                <span className="hidden text-xs text-muted-foreground sm:inline">
                                                    {task.assignee.name}
                                                </span>
                                            )}
                                            <PriorityBadge priority={task.priority} />
                                            <StatusBadge status={isDone ? 'done' : task.status} />
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Members ({members.length})</CardTitle>
                        <CardDescription>
                            Project roles enforce View, Update, Manage, and Review policies.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-col divide-y divide-border">
                            {members.map((member) => (
                                <div key={member.id} className="flex items-center justify-between gap-3 py-2">
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-medium">{member.name}</p>
                                        <p className="truncate text-xs text-muted-foreground">{member.email}</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <RoleBadge role={member.join.role} />
                                        {can.manage && member.id !== project.owner_id && (
                                            <Button
                                                variant="ghost"
                                                size="icon-xs"
                                                onClick={() =>
                                                    router.delete(`/projects/${project.slug}/members/${member.id}`, {
                                                        preserveScroll: true,
                                                    })
                                                }
                                            >
                                                <Trash2Icon />
                                                <span className="sr-only">Remove member</span>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>

                        {can.manage && (
                            <Form
                                action={`/projects/${project.slug}/members`}
                                method="post"
                                resetOnSuccess
                                disableWhileProcessing
                                options={{ preserveScroll: true }}
                            >
                                {({ errors, processing }) => (
                                    <FieldGroup>
                                        <input type="hidden" name="role" value={inviteRole} />
                                        <div className="flex flex-wrap items-end gap-2">
                                            <Field className="min-w-44 flex-1" data-invalid={Boolean(errors.email)}>
                                                <FieldLabel htmlFor="invite-email">
                                                    Add existing user by email
                                                </FieldLabel>
                                                <Input
                                                    id="invite-email"
                                                    name="email"
                                                    type="email"
                                                    placeholder="teammate@example.com"
                                                    required
                                                    aria-invalid={Boolean(errors.email)}
                                                />
                                                {errors.email && <FieldError>{errors.email}</FieldError>}
                                            </Field>
                                            <Select value={inviteRole} onValueChange={(v) => v && setInviteRole(v)}>
                                                <SelectTrigger className="w-28">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectGroup>
                                                        <SelectItem value="editor">Editor</SelectItem>
                                                        <SelectItem value="viewer">Viewer</SelectItem>
                                                    </SelectGroup>
                                                </SelectContent>
                                            </Select>
                                            <Button type="submit" size="sm" disabled={processing}>
                                                <UserPlusIcon data-icon="inline-start" />
                                                Add
                                            </Button>
                                        </div>
                                    </FieldGroup>
                                )}
                            </Form>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Project Activity</CardTitle>
                        <CardDescription>
                            Loaded lazily via &lt;WhenVisible data=&quot;activity&quot;&gt;.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <WhenVisible
                            data="activity"
                            fallback={
                                <div className="flex flex-col gap-2">
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-4 w-3/4" />
                                </div>
                            }
                        >
                            {activity && activity.length > 0 ? (
                                <ul className="flex flex-col gap-2 text-xs">
                                    {activity.map((item) => (
                                        <li key={item.id} className="flex justify-between gap-2">
                                            <span>
                                                <span className="font-medium">{item.user?.name ?? 'System'}</span>{' '}
                                                <span className="text-muted-foreground">{item.description}</span>
                                            </span>
                                            <span className="shrink-0 font-mono text-muted-foreground">
                                                {new Date(item.created_at).toLocaleDateString()}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-xs text-muted-foreground">No recorded activity yet.</p>
                            )}
                        </WhenVisible>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
