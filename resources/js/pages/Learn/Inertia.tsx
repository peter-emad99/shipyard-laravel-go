import {
    CircleCheck,
    CircleDashed,
    CircleDot,
    Code2,
    ExternalLink,
    GraduationCap,
    Lightbulb,
    Search,
} from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import {
    INERTIA_DOCS,
    type InertiaConcept,
    inertiaConcepts,
    sections,
    type UnusedPart,
    type Usage,
    usageOf,
} from '@/learn/inertia';
import { useLearning } from '@/learn/LearningContext';
import { topicById } from '@/learn/registry';
import { cn } from '@/lib/utils';

type Filter = 'all' | Usage;

const usage: Record<Usage, { label: string; icon: typeof CircleCheck; tone: string }> = {
    used: {
        label: 'Used',
        icon: CircleCheck,
        tone: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    },
    partly: {
        label: 'Partly used',
        icon: CircleDot,
        tone: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
    },
    unused: {
        label: 'Not used',
        icon: CircleDashed,
        tone: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
    },
};

export default function LearnInertia() {
    const [filter, setFilter] = useState<Filter>('all');
    const [query, setQuery] = useState('');

    const counts = { used: 0, partly: 0, unused: 0 };
    for (const concept of inertiaConcepts) counts[usageOf(concept)]++;
    const parts = inertiaConcepts.flatMap((concept) => concept.unused ?? []);
    const adapterGaps = parts.filter((part) => part.blocked === 'adapter').length;

    const needle = query.trim().toLowerCase();
    const shown = inertiaConcepts.filter(
        (concept) =>
            (filter === 'all' || usageOf(concept) === filter) &&
            [concept.title, concept.idea, concept.shipyard ?? '', ...(concept.unused ?? []).map((item) => item.part)]
                .join(' ')
                .toLowerCase()
                .includes(needle),
    );

    return (
        <>
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <GraduationCap className="size-7 text-violet-600" /> Inertia, concept by concept
                    </span>
                }
                description={
                    <span className="block max-w-2xl">
                        Every idea in the Inertia v3 docs, including the ones tucked inside other pages. Each one says
                        what it is for, where Shipyard uses it, and, for the parts we don’t use, what they would do here
                        and why they aren’t built: Laravel for Go can’t do it yet, or it doesn’t fit Shipyard.
                    </span>
                }
                actions={
                    <Button variant="outline" nativeButton={false} render={<PageLink href="/learn" />}>
                        Back to the Learning hub
                    </Button>
                }
            />

            <section aria-label="Coverage" className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                <div className="flex h-2.5 overflow-hidden rounded-full bg-muted">
                    <div className="bg-emerald-500" style={{ flex: counts.used }} />
                    <div className="bg-amber-400" style={{ flex: counts.partly }} />
                    <div className="bg-zinc-300 dark:bg-zinc-600" style={{ flex: counts.unused }} />
                </div>
                <p className="text-sm text-muted-foreground">
                    Of {inertiaConcepts.length} concepts, Shipyard uses <strong>{counts.used}</strong> fully,{' '}
                    <strong>{counts.partly}</strong> in part, and <strong>{counts.unused}</strong> not at all. Of the{' '}
                    {parts.length} parts left unused, <strong>{adapterGaps}</strong> wait on the Go adapter and the rest
                    don’t fit this app.
                </p>
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <ToggleGroup
                    variant="outline"
                    spacing={0}
                    value={[filter]}
                    onValueChange={(value) => {
                        const next = value[0];
                        if (next) setFilter(next as Filter);
                    }}
                    aria-label="Usage"
                    className="bg-card"
                >
                    <ToggleGroupItem value="all" className="px-3">
                        All
                    </ToggleGroupItem>
                    {(Object.keys(usage) as Usage[]).map((key) => (
                        <ToggleGroupItem key={key} value={key} className="px-3">
                            {usage[key].label} <span className="text-xs tabular-nums opacity-70">{counts[key]}</span>
                        </ToggleGroupItem>
                    ))}
                </ToggleGroup>
                <div className="relative w-full sm:w-72">
                    <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="Search concepts"
                        aria-label="Search concepts"
                        className="bg-card pl-9"
                    />
                </div>
            </div>

            {shown.length === 0 && (
                <Empty className="border">
                    <EmptyHeader>
                        <EmptyTitle>Nothing matches</EmptyTitle>
                        <EmptyDescription>Try another word, or choose “All”.</EmptyDescription>
                    </EmptyHeader>
                </Empty>
            )}

            {sections.map((section) => {
                const items = shown.filter((concept) => concept.section === section);
                if (items.length === 0) return null;

                return (
                    <section key={section} className="grid grid-cols-1 gap-3">
                        <h2 className="text-lg font-semibold">{section}</h2>
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            {items.map((concept) => (
                                <ConceptCard key={concept.id} concept={concept} />
                            ))}
                        </div>
                    </section>
                );
            })}
        </>
    );
}

function ConceptCard({ concept }: { concept: InertiaConcept }) {
    const { open } = useLearning();
    const [showCode, setShowCode] = useState(false);
    const state = usage[usageOf(concept)];
    const Icon = state.icon;

    return (
        <article id={concept.id} className="flex scroll-mt-20 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex items-start justify-between gap-2">
                <h3 className="font-medium">{concept.title}</h3>
                <Badge variant="secondary" className={cn('shrink-0', state.tone)}>
                    <Icon /> {state.label}
                </Badge>
            </div>

            <p className="text-sm text-muted-foreground">{renderInlineCode(concept.idea)}</p>

            {concept.shipyard && (
                <div className="grid gap-1 rounded-lg border-l-2 border-violet-500 bg-violet-50/60 px-3 py-2 text-sm dark:bg-violet-950/30">
                    <span className="text-xs font-semibold text-violet-700 dark:text-violet-300">In Shipyard</span>
                    <p>{renderInlineCode(concept.shipyard)}</p>
                </div>
            )}

            {concept.unused && concept.unused.length > 0 && (
                <div className="grid gap-1.5 text-sm">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                        <Lightbulb className="size-3.5" /> {concept.refs.length ? 'Not used' : 'How we could use it'}
                    </span>
                    <ul className="grid gap-1.5">
                        {concept.unused.map((item) => (
                            <li key={item.part} className="grid gap-1 rounded-lg bg-muted/50 px-3 py-2">
                                <span className="flex flex-wrap items-center gap-2">
                                    <span className="font-medium">{renderInlineCode(item.part)}</span>
                                    <BlockedBadge blocked={item.blocked} />
                                </span>
                                <span className="text-muted-foreground">{renderInlineCode(item.idea)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            )}

            {concept.phpOnly && (
                <p className="text-xs text-muted-foreground">
                    <span className="font-medium">Laravel PHP only:</span> {renderInlineCode(concept.phpOnly)}
                </p>
            )}

            <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
                {concept.refs.length > 0 && (
                    <Button variant="outline" size="sm" onClick={() => setShowCode(!showCode)} aria-expanded={showCode}>
                        <Code2 /> {showCode ? 'Hide the code' : 'Show the code'}
                    </Button>
                )}
                {concept.topics.map((id) => (
                    <Button key={id} variant="ghost" size="sm" onClick={() => open(id)}>
                        {topicById.get(id)?.title}
                    </Button>
                ))}
                <Button
                    variant="ghost"
                    size="sm"
                    className="ml-auto"
                    nativeButton={false}
                    render={<a href={`${INERTIA_DOCS}/${concept.docs}`} target="_blank" rel="noreferrer" />}
                >
                    Docs <ExternalLink />
                </Button>
            </div>

            {showCode && (
                <div className="grid gap-4 border-t pt-3">
                    {concept.refs.map((ref) => (
                        <CodeBlock key={`${ref.path}:${ref.anchor}`} codeRef={ref} />
                    ))}
                </div>
            )}
        </article>
    );
}

function BlockedBadge({ blocked }: { blocked: UnusedPart['blocked'] }) {
    return blocked === 'adapter' ? (
        <Badge variant="outline" className="border-rose-300 text-rose-700 dark:border-rose-800 dark:text-rose-300">
            Go adapter can’t yet
        </Badge>
    ) : (
        <Badge variant="outline">Doesn’t fit Shipyard</Badge>
    );
}
