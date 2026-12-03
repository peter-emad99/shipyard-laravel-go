import { Link } from '@inertiajs/react';

import { Avatar } from '@/components/Avatar';
import { Skeleton } from '@/components/PageHeader';
import type { ActivityEntry } from '@/types/shipyard';

export function ActivityFeed({ entries }: { entries: ActivityEntry[] }) {
    if (entries.length === 0) return <p className="text-sm text-muted-foreground">No activity yet.</p>;

    return (
        <ol className="grid gap-3">
            {entries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 text-sm">
                    {entry.user ? (
                        <Avatar user={entry.user} />
                    ) : (
                        <span className="size-7 shrink-0 rounded-full bg-muted" />
                    )}
                    <p className="min-w-0 flex-1">
                        <span className="font-medium">{entry.user?.name ?? 'Someone'}</span>{' '}
                        <Description entry={entry} />
                        <span className="block text-xs text-muted-foreground">{entry.when}</span>
                    </p>
                </li>
            ))}
        </ol>
    );
}

function Description({ entry }: { entry: ActivityEntry }) {
    const { title, url } = entry.subject;
    const quotePatterns = [`“${title}”`, `"${title}"`];
    let splitParts: string[] | null = null;
    for (const pattern of quotePatterns) {
        if (entry.description.includes(pattern)) {
            splitParts = entry.description.split(pattern);
            break;
        }
    }

    const link = (
        <Link href={url} className="font-medium text-foreground hover:underline">
            {title}
        </Link>
    );

    if (splitParts && splitParts.length > 1) {
        const [before, ...after] = splitParts;
        return (
            <span className="text-muted-foreground">
                {before}
                {link}
                {after.join(title)}
            </span>
        );
    }

    return (
        <span className="text-muted-foreground">
            {entry.description}
            {entry.subject.kind === 'task' && <> · {link}</>}
        </span>
    );
}

export function FeedSkeleton({ rows = 5 }: { rows?: number }) {
    return (
        <div className="grid gap-3">
            {Array.from({ length: rows }, (_, i) => (
                <div key={i} className="flex items-start gap-3">
                    <Skeleton className="size-7 shrink-0 rounded-full" />
                    <div className="grid flex-1">
                        <div className="flex h-5 items-center">
                            <Skeleton className="h-3.5 w-4/5" />
                        </div>
                        <div className="flex h-4 items-center">
                            <Skeleton className="h-3 w-16" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
