import { router, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BookOpen,
    Brain,
    Check,
    ChevronRight,
    ClipboardCheck,
    Code2,
    Eye,
    EyeOff,
    GraduationCap,
    Map as MapIcon,
    MousePointerClick,
    RotateCcw,
    Route,
    Search,
    ShieldCheck,
    Terminal,
    UserCheck,
    X,
} from 'lucide-react';
import { useMemo, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { renderInlineCode } from '@/learn/CodeDrawer';
import { lessons, parts } from '@/learn/course';
import { GoInOneMinute } from '@/learn/course/OneMinute';
import { Code, LessonLinks, statusBadgeTone, StatusIcon } from '@/learn/course/parts';
import { diagnostic, stages } from '@/learn/course/roadmap';
import { decodedSnippets } from '@/learn/course/decoder';
import { ReadRealCode } from '@/learn/course/ReadRealCode';
import { RecallList } from '@/learn/course/sections';
import { syntaxCategories, type SyntaxCategory, syntaxItems } from '@/learn/course/syntax';
import { reviewDue, type Status, useProgress } from '@/learn/course/useProgress';
import {
    compilerChecks,
    compilerMessages,
    type Exercise,
    exercises,
    language,
    mindset,
    yourChecks,
} from '@/learn/language';
import { cn } from '@/lib/utils';

type TabId = 'curriculum' | 'syntax' | 'realcode' | 'mindset' | 'diagnostic' | 'review' | 'reference';
type FilterStatus = 'All' | 'Not started' | 'In progress' | 'Review needed' | 'Mastered';

const validTabs = new Set<TabId>(['curriculum', 'syntax', 'realcode', 'mindset', 'diagnostic', 'review', 'reference']);

const coverage = {
    course: {
        label: 'In this course',
        tone: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
    },
    partly: { label: 'Partly here', tone: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300' },
    outside: { label: 'Elsewhere', tone: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300' },
};

export default function LanguageIndex() {
    const { url } = usePage();
    const { progress, lesson: progressOf, answerDiagnostic } = useProgress();
    const [lessonQuery, setLessonQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<FilterStatus>('All');
    const [readerOnly, setReaderOnly] = useState(false);
    const [syntaxQuery, setSyntaxQuery] = useState('');
    const [syntaxCategory, setSyntaxCategory] = useState<SyntaxCategory | 'All'>('All');
    const [messageQuery, setMessageQuery] = useState('');
    const [revealedExercises, setRevealedExercises] = useState<Record<string, boolean>>({});

    const params = new URLSearchParams(url.split('?')[1]);
    const rawTab = params.get('tab') as TabId | null;
    const activeTab: TabId = rawTab && validTabs.has(rawTab) ? rawTab : 'curriculum';

    const setTab = (next: string) => {
        if (!validTabs.has(next as TabId)) return;
        router.replace({
            url: next === 'curriculum' ? '/language' : `/language?tab=${next}`,
            preserveState: true,
            preserveScroll: true,
        });
    };

    const mastered = lessons.filter(({ id }) => progressOf(id).status === 'Mastered').length;
    const inProgress = lessons.filter(({ id }) => {
        const status = progressOf(id).status;
        return status === 'Learning' || status === 'Practicing';
    }).length;
    const due = lessons.filter(({ id }) => reviewDue(progressOf(id)));
    const next =
        due[0] ??
        lessons.find(({ id }) => {
            const status = progressOf(id).status;
            return status === 'Learning' || status === 'Practicing';
        }) ??
        lessons.find(({ id }) => progressOf(id).status === 'Not started') ??
        lessons[0];

    const readerCount = lessons.filter((lesson) => lesson.reader).length;
    const recallCards = lessons
        .filter((lesson) => progressOf(lesson.id).status !== 'Not started')
        .flatMap((lesson) => (lesson.recall ?? []).map((card) => ({ ...card, lesson })));
    const percent = lessons.length > 0 ? Math.round((mastered / lessons.length) * 100) : 0;
    const answeredDiagnostic = diagnostic.filter(
        (item) => (progress.diagnostic[item.id] ?? '').trim().length > 0,
    ).length;
    const checkedExercises = exercises.filter((ex) => revealedExercises[ex.title]).length;

    const filteredParts = useMemo(() => {
        const needle = lessonQuery.trim().toLowerCase();
        return parts
            .map((part) => {
                const matching = part.lessons.filter((lesson) => {
                    const status = progressOf(lesson.id).status;
                    const matchesStatus =
                        statusFilter === 'All' ||
                        (statusFilter === 'In progress'
                            ? status === 'Learning' || status === 'Practicing'
                            : status === statusFilter);
                    const matchesQuery =
                        !needle || `${lesson.title} ${lesson.idea} ${part.title}`.toLowerCase().includes(needle);
                    return matchesStatus && matchesQuery && (!readerOnly || lesson.reader);
                });
                return { part, matching };
            })
            .filter(({ matching }) => matching.length > 0);
    }, [lessonQuery, statusFilter, readerOnly, progress]);

    const filteredMessages = useMemo(() => {
        const needle = messageQuery.trim().toLowerCase();
        if (!needle) return compilerMessages;
        return compilerMessages.filter((row) =>
            `${row.message} ${row.meaning} ${row.fix}`.toLowerCase().includes(needle),
        );
    }, [messageQuery]);

    const filteredSyntax = useMemo(() => {
        const needle = syntaxQuery.trim().toLowerCase();
        return syntaxItems.filter(
            (item) =>
                (syntaxCategory === 'All' || item.category === syntaxCategory) &&
                (!needle ||
                    `${item.syntax} ${item.name} ${item.category} ${item.readAs} ${item.example}`
                        .toLowerCase()
                        .includes(needle)),
        );
    }, [syntaxQuery, syntaxCategory]);

    const toggleAllExercises = () => {
        const allOpen = checkedExercises === exercises.length;
        const nextMap: Record<string, boolean> = {};
        if (!allOpen) {
            for (const ex of exercises) nextMap[ex.title] = true;
        }
        setRevealedExercises(nextMap);
    };

    const nextCtaLabel =
        due.length > 0 && next === due[0]
            ? `Review: ${next.title}`
            : progressOf(next.id).status === 'Not started' && mastered === 0 && inProgress === 0
              ? `Start: ${next.title}`
              : `Continue: ${next.title}`;

    return (
        <>
            <PageHeader
                title={`${language.name} course`}
                description={<span className="block max-w-3xl">{language.intro}</span>}
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/tours" />}>
                            <Route /> Code tours
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/learn" />}>
                            <GraduationCap /> Learning hub
                        </Button>
                        <Button nativeButton={false} render={<PageLink href={`/language/${next.id}`} />}>
                            {nextCtaLabel} <ArrowRight />
                        </Button>
                    </div>
                }
            />

            <section className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="grid gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold">Course progress</span>
                            <Badge variant="secondary" className="tabular-nums">
                                {mastered} / {lessons.length} mastered ({percent}%)
                            </Badge>
                            {inProgress > 0 && (
                                <Badge variant="outline" className="tabular-nums">
                                    {inProgress} in progress
                                </Badge>
                            )}
                            {due.length > 0 && (
                                <Badge
                                    variant="secondary"
                                    className="bg-amber-100 text-amber-800 tabular-nums dark:bg-amber-950 dark:text-amber-300"
                                >
                                    <RotateCcw className="size-3" /> {due.length} ready to review
                                </Badge>
                            )}
                        </div>
                        <p className="text-xs text-muted-foreground">
                            Progress is saved locally in your browser. Mark a lesson Mastered after passing its test and
                            explaining it unaided.
                        </p>
                    </div>
                    <Button size="sm" nativeButton={false} render={<PageLink href={`/language/${next.id}`} />}>
                        {nextCtaLabel} <ArrowRight />
                    </Button>
                </div>

                <Progress value={percent} aria-label="Course mastery progress" className="gap-0" />

                {due.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs dark:border-amber-900/70 dark:bg-amber-950/30">
                        <span className="font-medium text-amber-900 dark:text-amber-200">Due for review:</span>
                        <LessonLinks ids={due.map(({ id }) => id)} />
                    </div>
                )}
            </section>

            <Tabs value={activeTab} onValueChange={setTab} className="gap-5">
                <TabsList className="h-auto w-full flex-wrap justify-start gap-1 bg-muted/70 p-1">
                    <TabsTrigger value="curriculum" className="flex-none px-3 py-1.5">
                        <BookOpen className="size-4" /> Curriculum
                        <span className="text-xs tabular-nums opacity-70">{lessons.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="syntax" className="flex-none px-3 py-1.5">
                        <Code2 className="size-4" /> Syntax decoder
                        <span className="text-xs tabular-nums opacity-70">{syntaxItems.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="realcode" className="flex-none px-3 py-1.5">
                        <MousePointerClick className="size-4" /> Read real code
                        <span className="text-xs tabular-nums opacity-70">{decodedSnippets.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="mindset" className="flex-none px-3 py-1.5">
                        <Brain className="size-4" /> How Go thinks
                    </TabsTrigger>
                    <TabsTrigger value="diagnostic" className="flex-none px-3 py-1.5">
                        <ClipboardCheck className="size-4" /> Diagnostic
                        <span className="text-xs tabular-nums opacity-70">
                            {answeredDiagnostic}/{diagnostic.length}
                        </span>
                    </TabsTrigger>
                    <TabsTrigger value="review" className="flex-none px-3 py-1.5">
                        <Eye className="size-4" /> Review practice
                        <span className="text-xs tabular-nums opacity-70">{exercises.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="reference" className="flex-none px-3 py-1.5">
                        <Terminal className="size-4" /> Reference & Roadmap
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="curriculum" className="grid gap-6">
                    <GoInOneMinute />

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter lessons by status">
                            {(['All', 'Not started', 'In progress', 'Review needed', 'Mastered'] as const).map(
                                (status) => (
                                    <Button
                                        key={status}
                                        size="sm"
                                        variant={statusFilter === status ? 'default' : 'outline'}
                                        aria-pressed={statusFilter === status}
                                        onClick={() => setStatusFilter(status)}
                                    >
                                        {status}
                                    </Button>
                                ),
                            )}
                            <Button
                                size="sm"
                                variant={readerOnly ? 'default' : 'outline'}
                                aria-pressed={readerOnly}
                                onClick={() => setReaderOnly(!readerOnly)}
                                title="Short on time? These lessons are enough to read this app’s code."
                            >
                                ★ Reader track ({readerCount})
                            </Button>
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                            <Input
                                value={lessonQuery}
                                onChange={(event) => setLessonQuery(event.target.value)}
                                placeholder="Search lessons…"
                                aria-label="Search lessons"
                                className="bg-card pr-8 pl-9"
                            />
                            {lessonQuery && (
                                <button
                                    type="button"
                                    onClick={() => setLessonQuery('')}
                                    aria-label="Clear lesson search"
                                    className="absolute top-2 right-2 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {filteredParts.length === 0 ? (
                        <Empty className="border">
                            <EmptyHeader>
                                <EmptyTitle>No lessons match</EmptyTitle>
                                <EmptyDescription>Try clearing your search or status filter.</EmptyDescription>
                            </EmptyHeader>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setLessonQuery('');
                                    setStatusFilter('All');
                                    setReaderOnly(false);
                                }}
                            >
                                Reset filters
                            </Button>
                        </Empty>
                    ) : (
                        filteredParts.map(({ part, matching }) => {
                            const partMastered = part.lessons.filter(
                                ({ id }) => progressOf(id).status === 'Mastered',
                            ).length;
                            const partPercent = Math.round((partMastered / part.lessons.length) * 100);

                            return (
                                <section key={part.id} id={part.id} className="grid scroll-mt-20 grid-cols-1 gap-3">
                                    <div className="flex flex-wrap items-end justify-between gap-2">
                                        <div>
                                            <h2 className="text-lg font-semibold">{part.title}</h2>
                                            <p className="max-w-3xl text-sm text-muted-foreground">
                                                {renderInlineCode(part.summary)}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2.5">
                                            <span className="text-xs text-muted-foreground tabular-nums">
                                                {partMastered} / {part.lessons.length} mastered
                                            </span>
                                            <div className="w-20">
                                                <Progress value={partPercent} aria-label={`${part.title} progress`} />
                                            </div>
                                        </div>
                                    </div>

                                    <ol className="divide-y overflow-hidden rounded-xl border bg-card shadow-sm">
                                        {matching.map((lesson) => {
                                            const saved = progressOf(lesson.id);
                                            const isDue = reviewDue(saved);
                                            const globalNumber = lessons.indexOf(lesson) + 1;

                                            return (
                                                <li key={lesson.id}>
                                                    <PageLink
                                                        href={`/language/${lesson.id}`}
                                                        className="group flex items-center gap-3.5 p-4 transition-colors hover:bg-accent/70"
                                                    >
                                                        <StatusIcon status={saved.status} className="shrink-0" />
                                                        <span className="w-6 shrink-0 text-xs font-medium text-muted-foreground tabular-nums">
                                                            {String(globalNumber).padStart(2, '0')}
                                                        </span>
                                                        <span className="min-w-0 flex-1">
                                                            <span className="block font-medium group-hover:text-violet-700 dark:group-hover:text-violet-300">
                                                                {lesson.title}
                                                                {lesson.reader && (
                                                                    <span
                                                                        className="ml-1.5 text-amber-500"
                                                                        title="Reader track"
                                                                        aria-label="Reader track"
                                                                    >
                                                                        ★
                                                                    </span>
                                                                )}
                                                            </span>
                                                            <span className="block text-sm text-muted-foreground">
                                                                {renderInlineCode(lesson.idea)}
                                                            </span>
                                                        </span>
                                                        <span className="flex shrink-0 items-center gap-2">
                                                            {saved.confidence !== null && (
                                                                <span
                                                                    className="hidden text-xs text-muted-foreground tabular-nums sm:inline"
                                                                    title={`Confidence ${saved.confidence} of 5`}
                                                                >
                                                                    {saved.confidence}/5
                                                                </span>
                                                            )}
                                                            {isDue && saved.status !== 'Review needed' && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className="bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                                                                >
                                                                    Review due
                                                                </Badge>
                                                            )}
                                                            {saved.status !== 'Not started' && (
                                                                <Badge
                                                                    variant="secondary"
                                                                    className={statusBadgeTone[saved.status as Status]}
                                                                >
                                                                    {saved.status}
                                                                </Badge>
                                                            )}
                                                            <ChevronRight className="size-4 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5" />
                                                        </span>
                                                    </PageLink>
                                                </li>
                                            );
                                        })}
                                    </ol>
                                </section>
                            );
                        })
                    )}
                </TabsContent>

                <TabsContent value="syntax" className="grid gap-5">
                    <div>
                        <h2 className="text-lg font-semibold">Go syntax decoder</h2>
                        <p className="max-w-3xl text-sm text-muted-foreground">
                            Spot an unfamiliar symbol or pattern while reading Shipyard or any Go repo? Look it up here
                            for how to read it aloud, a real example, and the lesson that explains it.
                        </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter syntax by category">
                            {(['All', ...syntaxCategories] as const).map((cat) => (
                                <Button
                                    key={cat}
                                    size="sm"
                                    variant={syntaxCategory === cat ? 'default' : 'outline'}
                                    aria-pressed={syntaxCategory === cat}
                                    onClick={() => setSyntaxCategory(cat)}
                                >
                                    {cat}
                                </Button>
                            ))}
                        </div>
                        <div className="relative w-full sm:w-72">
                            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                            <Input
                                value={syntaxQuery}
                                onChange={(event) => setSyntaxQuery(event.target.value)}
                                placeholder="Search :=, *T, chan, defer, iota…"
                                aria-label="Search Go syntax"
                                className="bg-card pr-8 pl-9"
                            />
                            {syntaxQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSyntaxQuery('')}
                                    aria-label="Clear syntax search"
                                    className="absolute top-2 right-2 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                                >
                                    <X className="size-4" />
                                </button>
                            )}
                        </div>
                    </div>

                    {filteredSyntax.length === 0 ? (
                        <Empty className="border">
                            <EmptyHeader>
                                <EmptyTitle>No syntax matches</EmptyTitle>
                                <EmptyDescription>
                                    {renderInlineCode('Try searching by symbol (`:=`, `&`, `<-`) or keyword.')}
                                </EmptyDescription>
                            </EmptyHeader>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                    setSyntaxQuery('');
                                    setSyntaxCategory('All');
                                }}
                            >
                                Reset filters
                            </Button>
                        </Empty>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                            {filteredSyntax.map((item) => (
                                <article
                                    key={item.syntax}
                                    className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <code className="rounded-md bg-zinc-950 px-2 py-1 font-mono text-xs text-violet-300 dark:border dark:border-zinc-800">
                                            {item.syntax}
                                        </code>
                                        <Badge variant="outline" className="text-[11px]">
                                            {item.category}
                                        </Badge>
                                    </div>
                                    <div className="grid gap-1">
                                        <h3 className="font-medium">{item.name}</h3>
                                        <p className="text-sm text-muted-foreground">{renderInlineCode(item.readAs)}</p>
                                    </div>
                                    <Code code={item.example} />
                                    {item.lessons.length > 0 && (
                                        <div className="mt-auto flex flex-wrap items-center gap-2 pt-1 text-xs text-muted-foreground">
                                            <span>Deep dive:</span>
                                            <LessonLinks ids={item.lessons} />
                                        </div>
                                    )}
                                </article>
                            ))}
                        </div>
                    )}
                </TabsContent>

                <TabsContent value="realcode" className="grid gap-5">
                    <ReadRealCode />
                </TabsContent>

                <TabsContent value="mindset" className="grid gap-5">
                    <div>
                        <h2 className="text-lg font-semibold">How Go thinks</h2>
                        <p className="max-w-3xl text-sm text-muted-foreground">
                            Six mental models to keep in mind before the first lesson.
                        </p>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                        {mindset.map((item) => (
                            <div
                                key={item.title}
                                className="grid content-start gap-1.5 rounded-xl border bg-card p-4 shadow-sm"
                            >
                                <h3 className="font-medium">{renderInlineCode(item.title)}</h3>
                                <p className="text-sm text-muted-foreground">{renderInlineCode(item.text)}</p>
                            </div>
                        ))}
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                        <Checks icon={ShieldCheck} title="The compiler checks" items={compilerChecks} />
                        <Checks icon={UserCheck} title="You still check" items={yourChecks} />
                    </div>
                </TabsContent>

                <TabsContent value="diagnostic" className="grid gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <h2 className="text-lg font-semibold">Self-diagnostic</h2>
                            <p className="max-w-3xl text-sm text-muted-foreground">
                                Answer from memory before you start, and leave blank what you don’t know. Come back
                                later and compare.
                            </p>
                        </div>
                        <Badge variant="secondary" className="tabular-nums">
                            {answeredDiagnostic} of {diagnostic.length} answered
                        </Badge>
                    </div>

                    <ol className="grid grid-cols-1 gap-4">
                        {diagnostic.map((item, index) => {
                            const value = progress.diagnostic[item.id] ?? '';
                            const answered = value.trim().length > 0;
                            return (
                                <li
                                    key={item.id}
                                    className="grid grid-cols-1 gap-2.5 rounded-xl border bg-card p-4 shadow-sm"
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <Label htmlFor={item.id} className="leading-snug">
                                            {index + 1}. {item.question}
                                        </Label>
                                        {answered && (
                                            <Badge
                                                variant="secondary"
                                                className="shrink-0 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300"
                                            >
                                                Answered
                                            </Badge>
                                        )}
                                    </div>
                                    <Textarea
                                        id={item.id}
                                        rows={2}
                                        placeholder="Write what you know from memory…"
                                        value={value}
                                        onChange={(event) => answerDiagnostic(item.id, event.target.value)}
                                    />
                                    {item.lessons.length > 0 ? (
                                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                                            <span>Related lessons:</span>
                                            <LessonLinks ids={item.lessons} />
                                        </div>
                                    ) : (
                                        <p className="text-xs text-muted-foreground">
                                            Belongs to a later stage of the roadmap.
                                        </p>
                                    )}
                                </li>
                            );
                        })}
                    </ol>
                </TabsContent>

                <TabsContent value="review" className="grid gap-5">
                    <section className="grid gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">Answer from memory</h2>
                            <p className="max-w-3xl text-sm text-muted-foreground">
                                Say the answer out loud before you check it. Cards come from every lesson you have
                                started.
                            </p>
                        </div>
                        {recallCards.length === 0 ? (
                            <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
                                Start a lesson and its recall cards will appear here.
                            </p>
                        ) : (
                            <RecallList
                                items={recallCards.map(({ question, answer, lesson }) => ({
                                    question,
                                    answer: `${answer} (${lesson.title})`,
                                }))}
                            />
                        )}
                    </section>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-semibold">Review practice</h2>
                            <p className="max-w-3xl text-sm text-muted-foreground">
                                Code an AI could write. Each piece looks fine at first. Decide for yourself, then open
                                the answer.
                            </p>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge variant="secondary" className="tabular-nums">
                                {checkedExercises} / {exercises.length} checked
                            </Badge>
                            <Button variant="outline" size="sm" onClick={toggleAllExercises}>
                                {checkedExercises === exercises.length ? (
                                    <>
                                        <EyeOff /> Hide all
                                    </>
                                ) : (
                                    <>
                                        <Eye /> Reveal all
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-2">
                        {exercises.map((exercise) => (
                            <ExerciseCard
                                key={exercise.title}
                                exercise={exercise}
                                open={Boolean(revealedExercises[exercise.title])}
                                onToggle={() =>
                                    setRevealedExercises((current) => ({
                                        ...current,
                                        [exercise.title]: !current[exercise.title],
                                    }))
                                }
                            />
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="reference" className="grid gap-8">
                    <section id="messages" className="grid scroll-mt-20 grid-cols-1 gap-3">
                        <div className="flex flex-wrap items-end justify-between gap-3">
                            <div>
                                <h2 className="text-lg font-semibold">Compiler messages</h2>
                                <p className="max-w-3xl text-sm text-muted-foreground">
                                    The ones you’ll meet most often. Search by error text or symptom.
                                </p>
                            </div>
                            <div className="relative w-full sm:w-72">
                                <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                                <Input
                                    value={messageQuery}
                                    onChange={(event) => setMessageQuery(event.target.value)}
                                    placeholder="Filter compiler messages…"
                                    aria-label="Filter compiler messages"
                                    className="bg-card pr-8 pl-9"
                                />
                                {messageQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setMessageQuery('')}
                                        aria-label="Clear compiler message search"
                                        className="absolute top-2 right-2 rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                                    >
                                        <X className="size-4" />
                                    </button>
                                )}
                            </div>
                        </div>

                        {filteredMessages.length === 0 ? (
                            <Empty className="border">
                                <EmptyHeader>
                                    <EmptyTitle>No compiler messages match</EmptyTitle>
                                    <EmptyDescription>Try a shorter keyword from the error output.</EmptyDescription>
                                </EmptyHeader>
                            </Empty>
                        ) : (
                            <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                                <Table className="min-w-[720px]">
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead className="pl-4">Message</TableHead>
                                            <TableHead>What it means</TableHead>
                                            <TableHead>Usual fix</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredMessages.map((row) => (
                                            <TableRow key={row.message} className="*:whitespace-normal">
                                                <TableCell className="pl-4 font-mono text-xs">{row.message}</TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {renderInlineCode(row.meaning)}
                                                </TableCell>
                                                <TableCell className="text-muted-foreground">
                                                    {renderInlineCode(row.fix)}
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </div>
                        )}
                    </section>

                    <section id="roadmap" className="grid scroll-mt-20 grid-cols-1 gap-3">
                        <div>
                            <h2 className="flex items-center gap-2 text-lg font-semibold">
                                <MapIcon className="size-5 text-violet-600" /> After this course
                            </h2>
                            <p className="max-w-3xl text-sm text-muted-foreground">
                                The full path to production Go. This course covers the first stages; the later ones need
                                their own projects.
                            </p>
                        </div>
                        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
                            <Table className="min-w-[720px]">
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="pl-4">Stage</TableHead>
                                        <TableHead>Proof of understanding</TableHead>
                                        <TableHead>Where to learn it</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {stages.map((stage) => (
                                        <TableRow key={stage.number} className="*:whitespace-normal">
                                            <TableCell className="pl-4 font-medium">
                                                {stage.number}. {stage.title}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground">{stage.proof}</TableCell>
                                            <TableCell className="text-muted-foreground">
                                                <Badge
                                                    variant="secondary"
                                                    className={cn('mr-1.5 mb-0.5', coverage[stage.coverage].tone)}
                                                >
                                                    {coverage[stage.coverage].label}
                                                </Badge>
                                                {renderInlineCode(stage.here)}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </div>
                        <p className="text-sm text-muted-foreground">
                            Beside the course:{' '}
                            <a className="underline" href="https://go.dev/tour/" target="_blank" rel="noreferrer">
                                A Tour of Go
                            </a>{' '}
                            for syntax,{' '}
                            <a className="underline" href="https://gobyexample.com" target="_blank" rel="noreferrer">
                                Go by Example
                            </a>{' '}
                            for quick lookups, and{' '}
                            <a className="underline" href={language.book.href} target="_blank" rel="noreferrer">
                                {language.book.label}
                            </a>{' '}
                            for style. It predates generics and modules.
                        </p>
                    </section>
                </TabsContent>
            </Tabs>
        </>
    );
}

function Checks({ icon: Icon, title, items }: { icon: typeof Check; title: string; items: string[] }) {
    return (
        <div className="rounded-xl border bg-card p-4 shadow-sm">
            <h3 className="flex items-center gap-2 font-medium">
                <Icon className="size-4 text-violet-600" /> {title}
            </h3>
            <ul className="mt-2 grid gap-1.5 text-sm text-muted-foreground">
                {items.map((item) => (
                    <li key={item} className="flex gap-2">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>{renderInlineCode(item)}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ExerciseCard({ exercise, open, onToggle }: { exercise: Exercise; open: boolean; onToggle: () => void }) {
    return (
        <article className="flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <h3 className="font-medium">{exercise.title}</h3>
            <Code code={exercise.code} />
            <p className="text-sm">{renderInlineCode(exercise.question)}</p>
            {open && (
                <p className="rounded-lg border border-violet-200 bg-violet-50/60 p-3 text-sm dark:border-violet-900 dark:bg-violet-950/30">
                    {renderInlineCode(exercise.answer)}
                </p>
            )}
            <Button variant="outline" size="sm" className="self-start" onClick={onToggle}>
                {open ? (
                    <>
                        <EyeOff /> Hide the answer
                    </>
                ) : (
                    <>
                        <Eye /> Show the answer
                    </>
                )}
            </Button>
        </article>
    );
}
