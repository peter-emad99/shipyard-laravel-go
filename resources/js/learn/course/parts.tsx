import { Check, CheckCircle2, Circle, CircleDot, Copy, RotateCcw } from 'lucide-react';
import { useState } from 'react';

import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

import { highlight } from '../highlight';
import { lessonById } from './index';
import type { Status } from './useProgress';

export function Code({
    code,
    language = 'go',
    copyable = true,
}: {
    code: string;
    language?: string;
    copyable?: boolean;
}) {
    const [copied, setCopied] = useState(false);

    const copy = () => {
        void navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <div className="group relative overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
            {copyable && (
                <button
                    type="button"
                    onClick={copy}
                    aria-label="Copy code"
                    title="Copy code"
                    className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-md border border-zinc-800 bg-zinc-900/90 px-2 py-1 text-[11px] text-zinc-300 opacity-0 transition hover:bg-zinc-800 hover:text-white focus-visible:opacity-100 group-hover:opacity-100"
                >
                    {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
            )}
            <pre className="overflow-x-auto p-3 text-xs leading-relaxed">
                <code>{highlight(code, language)}</code>
            </pre>
        </div>
    );
}

export function LessonLinks({ ids }: { ids: string[] }) {
    return (
        <div className="flex flex-wrap gap-1.5">
            {ids.map((id) => (
                <Badge
                    key={id}
                    variant="secondary"
                    className="transition-colors hover:bg-violet-100 hover:text-violet-900 dark:hover:bg-violet-950 dark:hover:text-violet-200"
                    render={<PageLink href={`/language/${id}`} />}
                >
                    {lessonById.get(id)?.title}
                </Badge>
            ))}
        </div>
    );
}

export function StatusIcon({ status, className }: { status: Status; className?: string }) {
    switch (status) {
        case 'Mastered':
            return <CheckCircle2 className={cn('size-4 text-emerald-600 dark:text-emerald-400', className)} />;
        case 'Review needed':
            return <RotateCcw className={cn('size-4 text-amber-600 dark:text-amber-400', className)} />;
        case 'Learning':
        case 'Practicing':
            return <CircleDot className={cn('size-4 text-violet-600 dark:text-violet-400', className)} />;
        default:
            return <Circle className={cn('size-4 text-muted-foreground/50', className)} />;
    }
}

export const statusBadgeTone: Record<Status, string> = {
    'Not started': 'bg-zinc-100 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400',
    Learning: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
    Practicing: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
    'Review needed': 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    Mastered: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
};
