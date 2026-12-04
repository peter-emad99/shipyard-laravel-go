import { ChevronDown, Cpu } from 'lucide-react';
import { useState } from 'react';

import { PageLink } from '@/components/PageLink';
import { Button } from '@/components/ui/button';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { cn } from '@/lib/utils';

const runtimes = [
    {
        name: 'PHP-FPM',
        lines: [
            'A pool of worker processes.',
            'Every request boots the framework, runs, then frees everything.',
            'A worker waiting for MySQL does nothing else.',
            'Nothing is shared between requests.',
        ],
    },
    {
        name: 'Node',
        lines: [
            'One process, one JavaScript thread, an event loop.',
            'Boots once; module variables are shared.',
            'You yield with `await`; a long loop blocks everyone.',
            'One thing runs at a time.',
        ],
    },
    {
        name: 'Go',
        lines: [
            'One compiled binary, one process.',
            'Boots once; package variables are shared.',
            'Each request is a goroutine; waiting parks it automatically.',
            'Goroutines run on every core at the same time.',
        ],
    },
];

const ideas: { text: string; lesson: string }[] = [
    {
        text: 'The program starts once and keeps running. Package-level state lives as long as the process.',
        lesson: 'running',
    },
    {
        text: 'Code looks blocking, but a waiting goroutine costs no thread. The runtime is the event loop.',
        lesson: 'scheduler',
    },
    {
        text: 'Assignment copies values. Slices, maps, pointers and channels inside still share their data.',
        lesson: 'copying',
    },
    { text: 'Errors are ordinary return values. `if err != nil` is the control flow, not noise.', lesson: 'errs' },
    { text: 'Types fit interfaces by having the methods. Nothing says `implements`.', lesson: 'interfaces' },
    { text: 'Anything two goroutines touch needs a mutex, a channel, or one owner.', lesson: 'mutexes' },
];

export function GoInOneMinute() {
    const [open, setOpen] = useState(true);

    return (
        <section className="rounded-xl border bg-card shadow-sm">
            <div className="flex items-center justify-between gap-3 p-4">
                <div className="flex items-center gap-2.5">
                    <Cpu className="size-5 text-violet-600 dark:text-violet-400" />
                    <div>
                        <h2 className="font-semibold">Go in one minute</h2>
                        <p className="text-sm text-muted-foreground">How your code runs, next to what you know.</p>
                    </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>
                    {open ? 'Hide' : 'Show'}
                    <ChevronDown className={cn('transition-transform', open && 'rotate-180')} />
                </Button>
            </div>

            {open && (
                <div className="grid gap-4 border-t p-4">
                    <div className="grid gap-3 md:grid-cols-3">
                        {runtimes.map((runtime) => (
                            <div
                                key={runtime.name}
                                className={cn(
                                    'rounded-lg border p-3',
                                    runtime.name === 'Go' &&
                                        'border-violet-300 bg-violet-50/60 dark:border-violet-800 dark:bg-violet-950/30',
                                )}
                            >
                                <h3 className="mb-1.5 text-sm font-semibold">{runtime.name}</h3>
                                <ul className="grid gap-1 text-sm text-muted-foreground">
                                    {runtime.lines.map((line) => (
                                        <li key={line}>{renderInlineCode(line)}</li>
                                    ))}
                                </ul>
                            </div>
                        ))}
                    </div>

                    <ol className="grid gap-2 sm:grid-cols-2">
                        {ideas.map((idea, index) => (
                            <li key={idea.lesson}>
                                <PageLink
                                    href={`/language/${idea.lesson}`}
                                    className="flex h-full gap-2.5 rounded-lg border p-3 text-sm transition-colors hover:bg-accent/70"
                                >
                                    <span className="font-semibold text-violet-700 tabular-nums dark:text-violet-300">
                                        {index + 1}
                                    </span>
                                    <span>{renderInlineCode(idea.text)}</span>
                                </PageLink>
                            </li>
                        ))}
                    </ol>
                </div>
            )}
        </section>
    );
}
