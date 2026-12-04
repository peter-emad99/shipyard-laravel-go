import { useState } from 'react';

import { PageLink } from '@/components/PageLink';
import { cn } from '@/lib/utils';

import { syntaxItems } from './syntax';

/** What to look for in Go source, and the syntax decoder entry that explains it. */
const detectors: { label: string; pattern: RegExp; entry: string }[] = [
    { label: ':=', pattern: /:=/, entry: 'Short variable declaration' },
    { label: 'if …; err != nil', pattern: /\bif [^{\n]*;[^{\n]*\{/, entry: 'If with init statement' },
    { label: '%w', pattern: /%w/, entry: 'Error wrapping' },
    { label: 'defer', pattern: /\bdefer\b/, entry: 'Deferred cleanup' },
    { label: '(r *T) method', pattern: /^func \(\w+ \*?\w+/m, entry: 'Method receiver' },
    { label: 'func(…) literal', pattern: /\bfunc\(/, entry: 'Function literal / closure' },
    { label: '&x / *T', pattern: /&\w|\*[A-Z]\w*|\*\w+\.\w+/, entry: 'Pointers (address, type, dereference)' },
    { label: '[T] type argument', pattern: /\w\[(?:\*?[\w.]+)(?:, ?\*?[\w.]+)*\]\(/, entry: 'Generic type arguments' },
    { label: '[T any] constraint', pattern: /\[\w+ (?:any|comparable|~|cmp\.)/, entry: 'Constraints' },
    { label: '.(T)', pattern: /\.\((?:type|\*?\w[\w.]*)\)/, entry: 'Type assertion & type switch' },
    { label: 'range', pattern: /\brange\b/, entry: 'Range loop' },
    { label: 'go f()', pattern: /\bgo (?:func\b|\w+\()/, entry: 'Launch a goroutine' },
    { label: '<-', pattern: /<-/, entry: 'Channel send & receive' },
    { label: 'select', pattern: /\bselect \{/, entry: 'Channel select' },
    { label: 'struct tag', pattern: /`\w+:"/, entry: 'Struct tags' },
    { label: 'v, ok :=', pattern: /\b\w+, ok :?=/, entry: 'Maps & comma-ok lookup' },
    { label: '_', pattern: /\b_,|, _ :?=|^\s*_ =/m, entry: 'Blank identifier' },
    { label: '...', pattern: /\.\.\.\w|\w\.\.\.\)/, entry: 'Variadic parameters & unpacking' },
    { label: 'switch {', pattern: /\bswitch \{/, entry: 'Switch without a value' },
    { label: 'func init()', pattern: /^func init\(\)/m, entry: 'Package initializer' },
    { label: 'iota', pattern: /\biota\b/, entry: 'Constant counter' },
    { label: 'panic / recover', pattern: /\b(?:panic|recover)\(/, entry: 'Panic and recover' },
    { label: 'make(chan T, n)', pattern: /make\(chan [\w.*]+, /, entry: 'Buffered channel' },
    { label: 'wg.Go', pattern: /\.Go\(func/, entry: 'WaitGroup' },
    { label: 'Lock()', pattern: /\.Lock\(\)/, entry: 'Mutex' },
    { label: '`raw string`', pattern: /= `|\(`/, entry: 'String and rune literals' },
];

const entries = new Map(syntaxItems.map((item) => [item.name, item]));

export function symbolsIn(code: string) {
    return detectors
        .filter(({ pattern }) => pattern.test(code))
        .flatMap(({ label, entry }) => {
            const item = entries.get(entry);
            return item ? [{ label, item }] : [];
        });
}

const plain = (text: string) =>
    text.split(/(`[^`]+`)/).map((part, index) =>
        part.startsWith('`') ? (
            <code key={index} className="rounded bg-muted px-1 font-mono text-[0.92em]">
                {part.slice(1, -1)}
            </code>
        ) : (
            part
        ),
    );

/** Chips for the Go constructs found in a snippet. Click one to read what it means. */
export function SymbolChips({ code }: { code: string }) {
    const found = symbolsIn(code);
    const [open, setOpen] = useState<string | null>(null);
    if (found.length === 0) return null;
    const current = found.find(({ label }) => label === open);

    return (
        <div className="grid gap-1.5">
            <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Go syntax in this snippet">
                <span className="mr-1 text-[11px] text-muted-foreground">In this code:</span>
                {found.map(({ label }) => (
                    <button
                        key={label}
                        type="button"
                        onClick={() => setOpen(open === label ? null : label)}
                        aria-pressed={open === label}
                        className={cn(
                            'rounded-md border px-1.5 py-0.5 font-mono text-[11px] transition-colors hover:bg-accent',
                            open === label &&
                                'border-violet-400 bg-violet-50 text-violet-900 dark:bg-violet-950 dark:text-violet-200',
                        )}
                    >
                        {label}
                    </button>
                ))}
            </div>
            {current && (
                <div className="rounded-md border bg-muted/40 p-2.5 text-xs">
                    <p className="mb-1 font-medium">{current.item.name}</p>
                    <p className="text-muted-foreground">{plain(current.item.readAs)}</p>
                    {current.item.lessons.length > 0 && (
                        <p className="mt-1.5">
                            <PageLink
                                href={`/language/${current.item.lessons[0]}`}
                                className="text-violet-700 underline-offset-2 hover:underline dark:text-violet-300"
                            >
                                Open the lesson →
                            </PageLink>
                        </p>
                    )}
                </div>
            )}
        </div>
    );
}
