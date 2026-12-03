import { Form, Link, router, useForm, usePage, WhenVisible } from '@inertiajs/react';
import { useEcho } from '@laravel/echo-react';
import {
    ArrowLeftIcon,
    CheckCircle2Icon,
    CopyIcon,
    DownloadIcon,
    HeartIcon,
    PaperclipIcon,
    PlusIcon,
    RotateCcwIcon,
    ShieldCheckIcon,
    Trash2Icon,
    UploadIcon,
    XIcon,
} from 'lucide-react';
import { useState } from 'react';

import { AssigneePicker } from '@/components/AssigneePicker';
import { LearnBadge } from '@/components/LearnBadge';
import { formatBytes, PriorityBadge, ProjectDot, StatusBadge } from '@/components/StatusBadge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { AppLayout } from '@/layouts/AppLayout';
import type {
    Activity,
    ChecklistItem,
    CommentEntry,
    CommentLikeSummary,
    Priority,
    Project,
    SharedProps,
    Task,
    TaskStatus,
} from '@/types/shipyard';

interface Props {
    project: Project;
    can: {
        update: boolean;
        delete: boolean;
        review: boolean;
    };
    task: Task;
    comments: CommentEntry[];
    comments_total: number;
    likes: CommentLikeSummary[];
    activity?: Activity[];
}

function LiveTaskCommentsListener({ taskId }: { taskId: number }) {
    useEcho<{ task_id: number; comment: CommentEntry }>(
        `tasks.${taskId}`,
        'CommentPosted',
        (payload) => {
            router.appendToProp('comments', [payload.comment]);
        },
        [taskId],
    );
    return null;
}

export default function TaskShow({ project, can, task, comments, comments_total, likes, activity }: Props) {
    const { auth } = usePage<SharedProps>().props;
    const [title, setTitle] = useState(task.title);
    const [body, setBody] = useState(task.body);
    const [dueOn, setDueOn] = useState(task.due_on ?? '');
    const [reviewNote, setReviewNote] = useState('');

    const [checklist, setChecklist] = useState<ChecklistItem[]>(task.checklist ?? []);
    const [newItemTitle, setNewItemTitle] = useState('');

    const uploadForm = useForm<{ file: File | null }>({ file: null });

    const likesByComment = new Map(likes.map((l) => [l.comment_id, l]));
    const isDone = task.status === 'done' || task.completed_at !== null;
    const hasOlderComments = comments.length < comments_total;
    const oldestCommentId = comments[0]?.id;

    function patchTask(patch: Record<string, string | number | boolean | null>) {
        router.patch(`/tasks/${task.id}`, patch, {
            preserveScroll: true,
        });
    }

    function saveChecklist(nextItems: ChecklistItem[]) {
        setChecklist(nextItems);
        router.put(
            `/tasks/${task.id}/checklist`,
            { items: nextItems.map((i) => ({ title: i.title, done: i.done })) },
            { preserveScroll: true },
        );
    }

    function addChecklistItem(e: React.FormEvent) {
        e.preventDefault();
        const trimmed = newItemTitle.trim();
        if (!trimmed) return;
        setNewItemTitle('');
        saveChecklist([...checklist, { title: trimmed, done: false }]);
    }

    function submitUpload(e: React.FormEvent) {
        e.preventDefault();
        if (!uploadForm.data.file) return;
        uploadForm.post(`/tasks/${task.id}/attachments`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => uploadForm.reset(),
        });
    }

    function toggleLike(commentId: number) {
        const current = likesByComment.get(commentId);
        if (current?.mine) {
            router.delete(`/comments/${commentId}/like`, { preserveScroll: true });
        } else {
            router.post(`/comments/${commentId}/like`, {}, { preserveScroll: true });
        }
    }

    return (
        <AppLayout
            title={task.title}
            actions={
                <div className="flex flex-wrap items-center gap-2">
                    {typeof window !== 'undefined' && <LiveTaskCommentsListener taskId={task.id} />}
                    <LearnBadge lessonId="task-patch" label="PATCH & useHttp" />
                    <Button variant="outline" size="sm" render={<Link href={`/projects/${project.slug}`} />}>
                        <ArrowLeftIcon data-icon="inline-start" />
                        {project.name}
                    </Button>
                    {can.update && (
                        <>
                            <Button
                                variant={isDone ? 'outline' : 'default'}
                                size="sm"
                                onClick={() =>
                                    isDone
                                        ? router.delete(`/tasks/${task.id}/completion`, { preserveScroll: true })
                                        : router.post(`/tasks/${task.id}/completion`, {}, { preserveScroll: true })
                                }
                            >
                                {isDone ? (
                                    <>
                                        <RotateCcwIcon data-icon="inline-start" />
                                        Reopen
                                    </>
                                ) : (
                                    <>
                                        <CheckCircle2Icon data-icon="inline-start" />
                                        Mark done
                                    </>
                                )}
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => router.post(`/tasks/${task.id}/copies`)}>
                                <CopyIcon data-icon="inline-start" />
                                Duplicate
                            </Button>
                        </>
                    )}
                    {can.delete && (
                        <Button
                            variant="destructive"
                            size="icon-sm"
                            onClick={() => {
                                if (window.confirm('Delete this task?')) {
                                    router.delete(`/tasks/${task.id}`);
                                }
                            }}
                        >
                            <Trash2Icon />
                            <span className="sr-only">Delete task</span>
                        </Button>
                    )}
                </div>
            }
        >
            <div className="grid gap-6 lg:grid-cols-3">
                <div className="flex flex-col gap-6 lg:col-span-2">
                    {task.status === 'review' && (
                        <Card className="border-amber-500/40 bg-amber-500/5">
                            <CardHeader className="flex flex-row items-center justify-between">
                                <div>
                                    <CardTitle className="flex items-center gap-2 text-base">
                                        <ShieldCheckIcon className="size-4 text-amber-600 dark:text-amber-400" />
                                        Review Workflow Active
                                    </CardTitle>
                                    <CardDescription>
                                        Backed by durable <code className="font-mono">workflows.ReviewTask</code> with
                                        multi-reviewer inbox and signed approval links.
                                    </CardDescription>
                                </div>
                                <LearnBadge lessonId="task-review" label="Review Workflow" />
                            </CardHeader>
                            <CardContent className="flex flex-col gap-3">
                                {can.review ? (
                                    <>
                                        <Textarea
                                            value={reviewNote}
                                            onChange={(e) => setReviewNote(e.target.value)}
                                            placeholder="Optional review feedback (used when requesting changes)..."
                                            rows={2}
                                        />
                                        <div className="flex flex-wrap gap-2">
                                            <Button
                                                size="sm"
                                                onClick={() =>
                                                    router.post(
                                                        `/tasks/${task.id}/review`,
                                                        { decision: 'approve', note: reviewNote },
                                                        { preserveScroll: true, onSuccess: () => setReviewNote('') },
                                                    )
                                                }
                                            >
                                                Approve task
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() =>
                                                    router.post(
                                                        `/tasks/${task.id}/review`,
                                                        { decision: 'changes', note: reviewNote },
                                                        { preserveScroll: true, onSuccess: () => setReviewNote('') },
                                                    )
                                                }
                                            >
                                                Request changes
                                            </Button>
                                        </div>
                                    </>
                                ) : (
                                    <Alert>
                                        <AlertDescription>
                                            Awaiting approval from project reviewers (editors other than the assignee,
                                            or the project owner).
                                        </AlertDescription>
                                    </Alert>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <ProjectDot color={project.color} />
                                <span>{project.name}</span>
                                <span>·</span>
                                <span className="font-mono">#{task.id}</span>
                            </div>
                            <Input
                                value={title}
                                disabled={!can.update}
                                onChange={(e) => setTitle(e.target.value)}
                                onBlur={() => {
                                    if (title.trim() && title !== task.title) {
                                        patchTask({ title });
                                    }
                                }}
                                className="text-lg font-semibold"
                            />
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            <Textarea
                                value={body}
                                disabled={!can.update}
                                onChange={(e) => setBody(e.target.value)}
                                onBlur={() => {
                                    if (body !== task.body) {
                                        patchTask({ body });
                                    }
                                }}
                                placeholder="Write task details, acceptance criteria, or notes..."
                                rows={5}
                            />
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Checklist ({checklist.filter((c) => c.done).length}/{checklist.length})
                                </CardTitle>
                                <CardDescription>
                                    Validated via nested Go slice rules (
                                    <code className="font-mono">[]ChecklistItemForm</code>).
                                </CardDescription>
                            </div>
                            <LearnBadge lessonId="task-checklist" label="Nested Rules" />
                        </CardHeader>
                        <CardContent className="flex flex-col gap-3">
                            {checklist.map((item, idx) => (
                                <div
                                    key={`${item.id ?? idx}-${item.title}`}
                                    className="flex items-center justify-between gap-2"
                                >
                                    <label className="flex flex-1 items-center gap-2.5 text-sm">
                                        <Checkbox
                                            checked={item.done}
                                            disabled={!can.update}
                                            onCheckedChange={(checked) => {
                                                const next = checklist.map((c, i) =>
                                                    i === idx ? { ...c, done: Boolean(checked) } : c,
                                                );
                                                saveChecklist(next);
                                            }}
                                        />
                                        <span className={item.done ? 'line-through text-muted-foreground' : undefined}>
                                            {item.title}
                                        </span>
                                    </label>
                                    {can.update && (
                                        <Button
                                            variant="ghost"
                                            size="icon-xs"
                                            onClick={() => saveChecklist(checklist.filter((_, i) => i !== idx))}
                                        >
                                            <XIcon />
                                            <span className="sr-only">Remove item</span>
                                        </Button>
                                    )}
                                </div>
                            ))}

                            {can.update && (
                                <form onSubmit={addChecklistItem} className="flex gap-2 pt-1">
                                    <Input
                                        value={newItemTitle}
                                        onChange={(e) => setNewItemTitle(e.target.value)}
                                        placeholder="Add checklist item..."
                                    />
                                    <Button type="submit" variant="outline" size="sm">
                                        <PlusIcon data-icon="inline-start" />
                                        Add
                                    </Button>
                                </form>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <PaperclipIcon className="size-4" />
                                    Attachments ({task.attachments?.length ?? 0})
                                </CardTitle>
                                <CardDescription>
                                    Checked by custom <code className="font-mono">AttachmentFile</code> rule &amp;{' '}
                                    <code className="font-mono">SignatureScanner</code> (rejects EICAR).
                                </CardDescription>
                            </div>
                            <LearnBadge lessonId="task-attachments" label="Scanner & Rule" />
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            {task.attachments && task.attachments.length > 0 && (
                                <div className="flex flex-col divide-y divide-border">
                                    {task.attachments.map((att) => (
                                        <div
                                            key={att.id}
                                            className="flex items-center justify-between gap-2 py-2 text-sm"
                                        >
                                            <div className="min-w-0">
                                                <p className="truncate font-medium">{att.name}</p>
                                                <p className="font-mono text-xs text-muted-foreground">
                                                    {formatBytes(att.size)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon-xs"
                                                    render={<a href={`/attachments/${att.id}`} />}
                                                >
                                                    <DownloadIcon />
                                                    <span className="sr-only">Download</span>
                                                </Button>
                                                {can.update && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon-xs"
                                                        onClick={() =>
                                                            router.delete(`/attachments/${att.id}`, {
                                                                preserveScroll: true,
                                                            })
                                                        }
                                                    >
                                                        <Trash2Icon />
                                                        <span className="sr-only">Delete attachment</span>
                                                    </Button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {can.update && (
                                <form onSubmit={submitUpload} className="flex flex-col gap-2">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Input
                                            type="file"
                                            onChange={(e) => uploadForm.setData('file', e.target.files?.[0] ?? null)}
                                            className="max-w-xs"
                                        />
                                        <Button
                                            type="submit"
                                            size="sm"
                                            disabled={uploadForm.processing || !uploadForm.data.file}
                                        >
                                            {uploadForm.processing ? (
                                                <Spinner data-icon="inline-start" />
                                            ) : (
                                                <UploadIcon data-icon="inline-start" />
                                            )}
                                            Upload
                                        </Button>
                                        {uploadForm.processing && (
                                            <Button
                                                type="button"
                                                variant="outline"
                                                size="sm"
                                                onClick={() => uploadForm.cancel()}
                                            >
                                                Cancel
                                            </Button>
                                        )}
                                    </div>
                                    {uploadForm.progress && <Progress value={uploadForm.progress.percentage ?? 0} />}
                                    {uploadForm.errors.file && (
                                        <p className="text-xs text-destructive">{uploadForm.errors.file}</p>
                                    )}
                                </form>
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <div>
                                <CardTitle className="text-base">Comments ({comments_total})</CardTitle>
                                <CardDescription>
                                    Uses{' '}
                                    <code className="font-mono">inertia.Merge().Prepend().MatchOn(&quot;id&quot;)</code>{' '}
                                    and row-locked likes.
                                </CardDescription>
                            </div>
                            <LearnBadge lessonId="task-comments" label="Merge & Likes" />
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            {hasOlderComments && oldestCommentId && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="self-start"
                                    onClick={() =>
                                        router.get(
                                            `/tasks/${task.id}`,
                                            { before: oldestCommentId },
                                            { only: ['comments'], preserveScroll: true, preserveState: true },
                                        )
                                    }
                                >
                                    Load older comments ({comments_total - comments.length} more)
                                </Button>
                            )}

                            <div className="flex flex-col gap-3">
                                {comments.map((comment) => {
                                    const like = likesByComment.get(comment.id);
                                    const count = like?.count ?? comment.likes_count;
                                    const mine = like?.mine ?? false;
                                    return (
                                        <div
                                            key={comment.id}
                                            className="flex flex-col gap-1.5 rounded-lg border border-border p-3 text-sm"
                                        >
                                            <div className="flex items-center justify-between gap-2 text-xs">
                                                <span className="font-medium">{comment.user.name}</span>
                                                <div className="flex items-center gap-2 text-muted-foreground">
                                                    <span>{comment.when}</span>
                                                    {(auth.is_admin || auth.user?.id === comment.user.id) && (
                                                        <Button
                                                            variant="ghost"
                                                            size="icon-xs"
                                                            onClick={() =>
                                                                router.delete(`/comments/${comment.id}`, {
                                                                    preserveScroll: true,
                                                                })
                                                            }
                                                        >
                                                            <Trash2Icon />
                                                            <span className="sr-only">Delete comment</span>
                                                        </Button>
                                                    )}
                                                </div>
                                            </div>
                                            <p className="whitespace-pre-wrap text-foreground/90">{comment.body}</p>
                                            <div>
                                                <Button
                                                    variant={mine ? 'secondary' : 'ghost'}
                                                    size="xs"
                                                    onClick={() => toggleLike(comment.id)}
                                                >
                                                    <HeartIcon
                                                        data-icon="inline-start"
                                                        className={mine ? 'fill-current text-rose-500' : undefined}
                                                    />
                                                    {count}
                                                </Button>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <Separator />

                            <Form
                                action={`/tasks/${task.id}/comments`}
                                method="post"
                                resetOnSuccess
                                disableWhileProcessing
                                options={{ preserveScroll: true }}
                            >
                                {({ errors, processing }) => (
                                    <FieldGroup>
                                        <Field data-invalid={Boolean(errors.body)}>
                                            <FieldLabel htmlFor="comment-body">Add a comment</FieldLabel>
                                            <Textarea
                                                id="comment-body"
                                                name="body"
                                                placeholder="Share an update or ask a teammate..."
                                                rows={3}
                                                required
                                                aria-invalid={Boolean(errors.body)}
                                            />
                                            {errors.body && <FieldError>{errors.body}</FieldError>}
                                        </Field>
                                        <div>
                                            <Button type="submit" size="sm" disabled={processing}>
                                                {processing && <Spinner data-icon="inline-start" />}
                                                Post comment
                                            </Button>
                                        </div>
                                    </FieldGroup>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                </div>

                <div className="flex flex-col gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Details</CardTitle>
                            <CardDescription>Each change sends a partial PATCH.</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <FieldGroup>
                                <Field>
                                    <FieldLabel>Status</FieldLabel>
                                    <Select
                                        value={task.status}
                                        disabled={!can.update}
                                        onValueChange={(v) => v && patchTask({ status: v as TaskStatus })}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                <SelectItem value="todo">To do</SelectItem>
                                                <SelectItem value="in_progress">In progress</SelectItem>
                                                <SelectItem value="review">In review (starts workflow)</SelectItem>
                                                <SelectItem value="done">Done</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </Field>

                                <Field>
                                    <FieldLabel>Priority</FieldLabel>
                                    <Select
                                        value={task.priority}
                                        disabled={!can.update}
                                        onValueChange={(v) => v && patchTask({ priority: v as Priority })}
                                    >
                                        <SelectTrigger className="w-full">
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
                                </Field>

                                <Field>
                                    <FieldLabel>Assignee (useHttp)</FieldLabel>
                                    <AssigneePicker
                                        projectSlug={project.slug}
                                        value={task.assignee ?? null}
                                        disabled={!can.update}
                                        onSelect={(userId) => patchTask({ assignee_id: userId })}
                                    />
                                </Field>

                                <Field>
                                    <FieldLabel htmlFor="task-due-on">Due date</FieldLabel>
                                    <Input
                                        id="task-due-on"
                                        type="date"
                                        value={dueOn}
                                        disabled={!can.update}
                                        onChange={(e) => {
                                            setDueOn(e.target.value);
                                            patchTask({ due_on: e.target.value || null });
                                        }}
                                    />
                                </Field>
                            </FieldGroup>

                            <Separator />

                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                <StatusBadge status={task.status} />
                                <PriorityBadge priority={task.priority} />
                                {task.creator && <Badge variant="outline">By {task.creator.name}</Badge>}
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Task Activity</CardTitle>
                            <CardDescription>Loaded via &lt;WhenVisible&gt;.</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <WhenVisible
                                data="activity"
                                fallback={
                                    <div className="flex flex-col gap-2">
                                        <Skeleton className="h-3.5 w-full" />
                                        <Skeleton className="h-3.5 w-2/3" />
                                    </div>
                                }
                            >
                                {activity && activity.length > 0 ? (
                                    <ul className="flex flex-col gap-2 text-xs">
                                        {activity.map((item) => (
                                            <li key={item.id} className="flex flex-col gap-0.5">
                                                <span>
                                                    <span className="font-medium">{item.user?.name ?? 'System'}</span>{' '}
                                                    <span className="text-muted-foreground">{item.description}</span>
                                                </span>
                                                <span className="font-mono text-[10px] text-muted-foreground">
                                                    {new Date(item.created_at).toLocaleString()}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <p className="text-xs text-muted-foreground">No task activity yet.</p>
                                )}
                            </WhenVisible>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </AppLayout>
    );
}
