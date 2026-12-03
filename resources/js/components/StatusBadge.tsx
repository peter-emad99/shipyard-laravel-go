import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { MemberRole, Priority, TaskStatus } from '@/types/shipyard';

const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: 'To do',
    in_progress: 'In progress',
    review: 'In review',
    done: 'Done',
};

const STATUS_VARIANT: Record<TaskStatus, 'outline' | 'secondary' | 'default'> = {
    todo: 'outline',
    in_progress: 'secondary',
    review: 'secondary',
    done: 'default',
};

const PRIORITY_LABELS: Record<Priority, string> = {
    low: 'Low',
    medium: 'Medium',
    high: 'High',
    urgent: 'Urgent',
};

const PROJECT_DOT: Record<string, string> = {
    indigo: 'bg-indigo-500',
    emerald: 'bg-emerald-500',
    amber: 'bg-amber-500',
    rose: 'bg-rose-500',
    sky: 'bg-sky-500',
    violet: 'bg-violet-500',
};

export function StatusBadge({ status }: { status: TaskStatus }) {
    return <Badge variant={STATUS_VARIANT[status]}>{STATUS_LABELS[status]}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
    return (
        <Badge variant={priority === 'urgent' ? 'destructive' : priority === 'high' ? 'secondary' : 'outline'}>
            {PRIORITY_LABELS[priority]}
        </Badge>
    );
}

export function RoleBadge({ role }: { role: MemberRole }) {
    return (
        <Badge
            variant={role === 'owner' ? 'default' : role === 'editor' ? 'secondary' : 'outline'}
            className="capitalize"
        >
            {role}
        </Badge>
    );
}

export function ProjectDot({ color, className }: { color: string; className?: string }) {
    return (
        <span
            className={cn('inline-block size-2.5 shrink-0 rounded-full', PROJECT_DOT[color] ?? 'bg-primary', className)}
        />
    );
}

export function userInitials(name: string): string {
    return name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase() ?? '')
        .join('');
}

export function formatBytes(bytes: number): string {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
