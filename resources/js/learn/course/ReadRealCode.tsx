import { MousePointerClick } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { cn } from '@/lib/utils';

import { highlight } from '../highlight';
import { decodedSnippets, segments } from './decoder';
import { LessonLinks } from './parts';

export function ReadRealCode() {
    const [snippetId, setSnippetId] = useState(decodedSnippets[0].id);
    const [selected, setSelected] = useState<number | null>(null);
    const [showAll, setShowAll] = useState(false);

    const snippet = decodedSnippets.find(({ id }) => id === snippetId) ?? decodedSnippets[0];
    const parts = segments(snippet.code);
    const marks = parts.flatMap((part, index) => (part.note ? [{ index, ...part }] : []));
    const current = selected === null ? null : parts[selected];

    const choose = (id: string) => {
        setSnippetId(id);
        setSelected(null);
    };

    return (
        <div className="grid gap-4">
            <div>
                <h2 className="text-lg font-semibold">Read real code</h2>
                <p className="max-w-3xl text-sm text-muted-foreground">
                    Code copied from this app, unchanged. Read it yourself first, then click an underlined piece to see
                    what it is. A check keeps every snippet identical to its file.
                </p>
            </div>

            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose a snippet">
                {decodedSnippets.map((item) => (
                    <Button
                        key={item.id}
                        size="sm"
                        variant={item.id === snippet.id ? 'default' : 'outline'}
                        aria-pressed={item.id === snippet.id}
                        onClick={() => choose(item.id)}
                    >
                        {item.title}
                    </Button>
                ))}
            </div>

            <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
                <div className="grid min-w-0 gap-2">
                    <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                        <span className="text-muted-foreground">{snippet.summary}</span>
                        <code className="text-xs text-muted-foreground">{snippet.path}</code>
                    </div>
                    <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-950 p-3 text-xs leading-relaxed text-zinc-100">
                        <code>
                            {parts.map((part, index) =>
                                part.note ? (
                                    <button
                                        key={index}
                                        type="button"
                                        onClick={() => setSelected(selected === index ? null : index)}
                                        aria-pressed={selected === index}
                                        className={cn(
                                            'cursor-pointer rounded-sm text-left underline decoration-violet-400/70 decoration-dotted underline-offset-4 hover:bg-violet-500/20',
                                            selected === index && 'bg-violet-500/30 decoration-solid',
                                        )}
                                    >
                                        {highlight(part.text, 'go')}
                                    </button>
                                ) : (
                                    <span key={index}>{highlight(part.text, 'go')}</span>
                                ),
                            )}
                        </code>
                    </pre>
                </div>

                <aside className="grid gap-3 lg:sticky lg:top-20">
                    <div className="rounded-xl border bg-card p-4 shadow-sm" aria-live="polite">
                        {current?.note ? (
                            <>
                                <p className="mb-2 font-mono text-xs break-words text-violet-700 dark:text-violet-300">
                                    {current.text.split('\n')[0]}
                                </p>
                                <p className="text-sm">{renderInlineCode(current.note)}</p>
                            </>
                        ) : (
                            <p className="flex items-start gap-2 text-sm text-muted-foreground">
                                <MousePointerClick className="mt-0.5 size-4 shrink-0" />
                                Click an underlined piece of code. There are {marks.length} in this snippet.
                            </p>
                        )}
                    </div>
                    <div className="grid gap-1.5">
                        <span className="text-xs font-medium text-muted-foreground">Lessons behind it</span>
                        <LessonLinks ids={snippet.lessons} />
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setShowAll(!showAll)}>
                        {showAll ? 'Hide all notes' : 'Show all notes'}
                    </Button>
                </aside>
            </div>

            {showAll && (
                <ol className="grid gap-2">
                    {marks.map((mark, number) => (
                        <li key={mark.index} className="grid gap-1 rounded-lg border bg-card p-3 text-sm">
                            <code className="text-xs break-words text-violet-700 dark:text-violet-300">
                                {number + 1}. {mark.text.split('\n')[0]}
                            </code>
                            <span>{renderInlineCode(mark.note ?? '')}</span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
}
