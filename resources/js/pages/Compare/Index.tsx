import { Link } from '@inertiajs/react';
import { ArrowRight, Check, Code2, Copy, GraduationCap, Languages, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { codePairs, comparison, type Verdict, verdicts } from '@/learn/comparison';
import { highlight } from '@/learn/highlight';
import { useLearning } from '@/learn/LearningContext';
import { cn } from '@/lib/utils';

const verdictOrder: Verdict[] = ['missing', 'different', 'extra', 'same', 'neither'];

const tone: Record<Verdict, string> = {
    same: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    different: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
    missing: 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300',
    extra: 'bg-violet-100 text-violet-800 dark:bg-violet-950 dark:text-violet-300',
    neither: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
};

export default function CompareIndex() {
    const { open } = useLearning();
    const [verdict, setVerdict] = useState<Verdict | null>(null);
    const [query, setQuery] = useState('');

    const areas = useMemo(() => {
        const needle = query.trim().toLowerCase();
        const rows = comparison.filter(
            (row) =>
                (!verdict || row.verdict === verdict) &&
                (!needle || `${row.area} ${row.feature} ${row.php} ${row.go}`.toLowerCase().includes(needle)),
        );

        return [...new Set(rows.map((row) => row.area))].map((area) => ({
            area,
            rows: rows.filter((row) => row.area === area),
        }));
    }, [verdict, query]);

    return (
        <>
            <PageHeader
                title="Laravel PHP and Laravel for Go"
                description="What’s the same, what’s different, and what’s missing. Compares Laravel 13 with go.laravel.com v0.1.0."
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/learn" />}>
                            <GraduationCap /> Learning hub
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/language" />}>
                            <Languages /> Go course
                        </Button>
                    </div>
                }
            />

            <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
                {verdictOrder.map((value) => (
                    <button
                        key={value}
                        type="button"
                        aria-pressed={verdict === value}
                        onClick={() => setVerdict(verdict === value ? null : value)}
                        className={cn(
                            'grid content-start gap-1 rounded-xl border bg-card p-4 text-left shadow-sm transition hover:shadow',
                            verdict === value && 'ring-2 ring-ring',
                        )}
                    >
                        <span className="text-2xl font-semibold tabular-nums">
                            {comparison.filter((row) => row.verdict === value).length}
                        </span>
                        <VerdictBadge verdict={value} />
                        <span className="text-xs text-muted-foreground">{verdicts[value].help}</span>
                    </button>
                ))}
            </div>

            <section className="grid gap-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-lg font-semibold">Side by side</h2>
                    <Button variant="outline" size="sm" onClick={() => open('reports.cte')}>
                        <Code2 /> See the CTE this app runs
                    </Button>
                </div>
                {codePairs.map((pair) => (
                    <article key={pair.title} className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                        <div>
                            <h3 className="font-medium">{pair.title}</h3>
                            <p className="text-sm text-muted-foreground">{renderInlineCode(pair.note)}</p>
                        </div>
                        <div className="grid gap-3 xl:grid-cols-2">
                            <Code label="Laravel PHP" code={pair.php} language="php" />
                            <Code label="Laravel for Go" code={pair.go} language="go" />
                        </div>
                    </article>
                ))}
            </section>

            <section className="grid gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-lg font-semibold">Feature by feature</h2>
                        {(verdict !== null || query.trim() !== '') && (
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                    setVerdict(null);
                                    setQuery('');
                                }}
                            >
                                <X className="size-3.5" /> Clear filters
                            </Button>
                        )}
                    </div>
                    <div className="relative w-full sm:w-64">
                        <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                        <Input
                            value={query}
                            onChange={(event) => setQuery(event.target.value)}
                            placeholder="Filter features…"
                            aria-label="Filter features"
                            className="bg-card pr-8 pl-9"
                        />
                        {query && (
                            <button
                                type="button"
                                onClick={() => setQuery('')}
                                aria-label="Clear feature filter"
                                className="absolute top-2 right-2 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                            >
                                <X className="size-4" />
                            </button>
                        )}
                    </div>
                </div>

                {areas.length > 1 && (
                    <nav aria-label="Jump to area" className="flex flex-wrap gap-1.5">
                        {areas.map(({ area, rows }) => (
                            <Button
                                key={area}
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                                nativeButton={false}
                                render={<a href={`#area-${area.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} />}
                            >
                                {area} <span className="tabular-nums opacity-60">{rows.length}</span>
                            </Button>
                        ))}
                    </nav>
                )}

                {areas.length === 0 && <p className="text-sm text-muted-foreground">No features match.</p>}

                {areas.map(({ area, rows }) => (
                    <div
                        key={area}
                        id={`area-${area.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                        className="scroll-mt-20 overflow-x-auto rounded-xl border bg-card shadow-sm"
                    >
                        <Table className="w-full min-w-[820px] table-fixed text-sm">
                            <colgroup>
                                <col className="w-[20%]" />
                                <col className="w-[14%]" />
                                <col className="w-[33%]" />
                                <col className="w-[33%]" />
                            </colgroup>
                            <TableHeader className="bg-muted/40 text-xs">
                                <TableRow>
                                    <TableHead className="px-4 py-2 font-semibold text-foreground">{area}</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Verdict</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Laravel PHP</TableHead>
                                    <TableHead className="px-4 py-2 font-medium">Laravel for Go</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {rows.map((row) => (
                                    <TableRow key={row.feature} className="align-top">
                                        <TableCell className="px-4 py-3 font-medium whitespace-normal">
                                            {row.feature}
                                        </TableCell>
                                        <TableCell className="px-4 py-3">
                                            <VerdictBadge verdict={row.verdict} />
                                        </TableCell>
                                        <Cell
                                            text={row.php}
                                            href={row.phpDoc && `https://laravel.com/docs/13.x/${row.phpDoc}`}
                                        />
                                        <Cell
                                            text={row.go}
                                            href={row.goDoc && `https://go.laravel.com/docs/${row.goDoc}`}
                                        />
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </div>
                ))}

                <p className="text-xs text-muted-foreground">
                    {renderInlineCode(
                        '“Missing” means it isn’t bundled in `go.laravel.com@v0.1.0` yet—a standard Go package or small custom guard may still cover it cleanly.',
                    )}{' '}
                    <Link href="/learn" className="inline-flex items-center gap-1 underline">
                        See what Shipyard uses <ArrowRight className="size-3" />
                    </Link>
                </p>
            </section>
        </>
    );
}

function VerdictBadge({ verdict }: { verdict: Verdict }) {
    return (
        <Badge variant="secondary" className={tone[verdict]}>
            {verdicts[verdict].label}
        </Badge>
    );
}

function Cell({ text, href }: { text: string; href?: string }) {
    return (
        <TableCell className="px-4 py-3 whitespace-normal text-muted-foreground">
            {renderInlineCode(text)}{' '}
            {href && (
                <a href={href} target="_blank" rel="noreferrer" className="text-xs whitespace-nowrap underline">
                    Docs
                </a>
            )}
        </TableCell>
    );
}

function Code({ label, code, language }: { label: string; code: string; language: string }) {
    const [copied, setCopied] = useState(false);

    const copy = () => {
        void navigator.clipboard?.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });
    };

    return (
        <div className="min-w-0 overflow-hidden rounded-lg border border-zinc-800 bg-zinc-950 text-zinc-100">
            <div className="flex items-center justify-between gap-2 border-b border-zinc-800 px-3 py-1.5 text-xs text-zinc-400">
                <span>{label}</span>
                <button
                    type="button"
                    onClick={copy}
                    className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-100"
                    title={`Copy ${label} snippet`}
                >
                    {copied ? <Check className="size-3 text-emerald-400" /> : <Copy className="size-3" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
            </div>
            <pre className="overflow-x-auto p-3 text-xs leading-relaxed">
                <code>{highlight(code, language)}</code>
            </pre>
        </div>
    );
}
