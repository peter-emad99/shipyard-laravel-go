import { router } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    ArrowRight,
    Check,
    CheckCircle2,
    Copy,
    Eye,
    EyeOff,
    HelpCircle,
    Lightbulb,
    ListTree,
} from 'lucide-react';
import { type ReactNode, useEffect, useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import { type Lesson, lessonById, lessons, partOf, parts } from '@/learn/course';
import { Code, statusBadgeTone, StatusIcon } from '@/learn/course/parts';
import {
    BrokenCode,
    CompareTable,
    DiagramStepper,
    QuizList,
    ReaderBadge,
    RecallList,
    TutorPrompt,
} from '@/learn/course/sections';
import { topicById } from '@/learn/registry';
import { loadPrediction, type Prediction } from '@/learn/course/predict';
import { statuses, useProgress } from '@/learn/course/useProgress';
import { cn } from '@/lib/utils';

function outlineOf(lesson: Lesson) {
    return [
        { id: 'idea', label: 'The idea', show: true },
        { id: 'model', label: 'How to think about it', show: true },
        { id: 'picture', label: 'Picture it', show: !!lesson.diagram },
        { id: 'predict', label: 'Predict the output', show: true },
        { id: 'in-app', label: 'In this app', show: true },
        { id: 'broken', label: 'Broken code', show: !!lesson.broken },
        { id: 'failure', label: 'How it fails', show: true },
        { id: 'recall', label: 'Answer from memory', show: !!lesson.recall?.length },
        { id: 'practice', label: 'Practice', show: true },
        { id: 'teach-back', label: 'Teach it back', show: true },
    ].filter((item) => item.show);
}

export default function LanguageShow({ lesson: id }: { lesson: string }) {
    const lesson = lessonById.get(id);

    return lesson ? <LessonPage key={id} lesson={lesson} /> : null;
}

function LessonPage({ lesson }: { lesson: Lesson }) {
    const [tocOpen, setTocOpen] = useState(false);
    const outline = outlineOf(lesson);
    const step = (id: string) => outline.findIndex((item) => item.id === id) + 1;
    const { lesson: progressOf, updateLesson } = useProgress();
    const index = lessons.indexOf(lesson);
    const previous = lessons[index - 1];
    const next = lessons[index + 1];
    const currentProgress = progressOf(lesson.id);
    const masteredCount = lessons.filter(({ id }) => progressOf(id).status === 'Mastered').length;
    const coursePercent = lessons.length > 0 ? Math.round((masteredCount / lessons.length) * 100) : 0;

    useEffect(() => {
        const onKeyDown = (event: KeyboardEvent) => {
            if (!event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
            const target = event.target as HTMLElement | null;
            if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
                return;
            }
            if (event.key === 'ArrowLeft' && previous) {
                event.preventDefault();
                router.visit(`/language/${previous.id}`);
            } else if (event.key === 'ArrowRight' && next) {
                event.preventDefault();
                router.visit(`/language/${next.id}`);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [previous, next]);

    const markMasteredAndContinue = () => {
        updateLesson(lesson.id, { status: 'Mastered' });
        router.visit(next ? `/language/${next.id}` : '/tours');
    };

    return (
        <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-[minmax(0,1fr)_17rem]">
            <div className="grid min-w-0 max-w-4xl grid-cols-1 gap-8">
                <div className="grid gap-3">
                    <PageHeader
                        title={lesson.title}
                        description={
                            <span className="flex flex-wrap items-center gap-2">
                                <PageLink href="/language" className="underline hover:text-foreground">
                                    Go course
                                </PageLink>
                                <span aria-hidden="true">·</span>
                                <span>{partOf(lesson.id)?.title}</span>
                                <span aria-hidden="true">·</span>
                                <span className="tabular-nums">
                                    Lesson {index + 1} of {lessons.length}
                                </span>
                                {lesson.reader && <ReaderBadge />}
                                {currentProgress.status !== 'Not started' && (
                                    <Badge variant="secondary" className={statusBadgeTone[currentProgress.status]}>
                                        {currentProgress.status}
                                    </Badge>
                                )}
                            </span>
                        }
                        actions={
                            <Button variant="outline" size="sm" className="xl:hidden" onClick={() => setTocOpen(true)}>
                                <ListTree /> All lessons
                            </Button>
                        }
                    />

                    <div className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-2.5 text-xs text-muted-foreground shadow-sm">
                        <span className="font-medium text-foreground tabular-nums">
                            {masteredCount}/{lessons.length} mastered
                        </span>
                        <div className="min-w-28 flex-1">
                            <Progress value={coursePercent} aria-label="Course progress" />
                        </div>
                        <span className="hidden items-center gap-1 sm:inline-flex">
                            <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Alt+←</kbd>
                            <kbd className="rounded border bg-muted px-1 py-0.5 font-mono text-[10px]">Alt+→</kbd>
                            <span>prev / next</span>
                        </span>
                    </div>

                    <nav aria-label="On this page" className="flex flex-wrap gap-1.5 xl:hidden">
                        {outline.map((item) => (
                            <Button
                                key={item.id}
                                variant="outline"
                                size="sm"
                                className="h-7 px-2.5 text-xs"
                                nativeButton={false}
                                render={<a href={`#${item.id}`} />}
                            >
                                {item.label}
                            </Button>
                        ))}
                    </nav>
                </div>

                <Section id="idea" step={step('idea')} title="The idea">
                    <div className="grid gap-2 rounded-xl border bg-card p-4 shadow-sm">
                        <p className="text-base font-medium">{renderInlineCode(lesson.idea)}</p>
                        <p className="text-sm text-muted-foreground">{renderInlineCode(lesson.why)}</p>
                        <p className="mt-1 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-sm text-violet-900 dark:bg-violet-950/40 dark:text-violet-200">
                            <HelpCircle className="mt-0.5 size-4 shrink-0" />
                            <span>
                                <span className="font-medium">Ask while reading code: </span>
                                {renderInlineCode(lesson.question)}
                            </span>
                        </p>
                    </div>
                </Section>

                <Section id="model" step={step('model')} title="How to think about it">
                    <ul className="grid list-disc gap-1.5 pl-5 text-sm">
                        {lesson.model.map((line) => (
                            <li key={line}>{renderInlineCode(line)}</li>
                        ))}
                    </ul>
                    <Code code={lesson.example} />
                    {lesson.compare && <CompareTable rows={lesson.compare} />}
                    <dl className="grid gap-3 text-sm md:grid-cols-2">
                        <Comparison title="Coming from PHP">{lesson.php}</Comparison>
                        <Comparison title="Coming from Node">{lesson.node}</Comparison>
                    </dl>
                </Section>

                {lesson.diagram && (
                    <Section id="picture" step={step('picture')} title="Picture it" summary="Step through it.">
                        <DiagramStepper diagram={lesson.diagram} />
                    </Section>
                )}

                <Section
                    id="predict"
                    step={step('predict')}
                    title="Predict the output"
                    summary="Say the answer out loud before you look. Every answer here is checked by `go test`."
                >
                    <Predict lesson={lesson} />
                    {lesson.quiz && <QuizList lessonId={lesson.id} quiz={lesson.quiz} />}
                </Section>

                <Section id="in-app" step={step('in-app')} title="In this app">
                    <CodeBlock codeRef={lesson.ref} />
                    {lesson.hub && lesson.hub.length > 0 && <HubLinks ids={lesson.hub} />}
                </Section>

                {lesson.broken && (
                    <Section
                        id="broken"
                        step={step('broken')}
                        title="Broken code"
                        summary="What is wrong, and what will Go say? Decide before you reveal it."
                    >
                        <BrokenCode broken={lesson.broken} />
                    </Section>
                )}

                <Section id="failure" step={step('failure')} title="How it fails in production">
                    <div className="grid gap-3 rounded-xl border border-amber-200 bg-amber-50/50 p-4 dark:border-amber-900/60 dark:bg-amber-950/20">
                        <p className="flex items-start gap-2 text-sm">
                            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                            <span>{renderInlineCode(lesson.failure)}</span>
                        </p>
                        <div className="grid gap-1.5 border-t border-amber-200/70 pt-3 dark:border-amber-900/50">
                            <p className="text-xs font-semibold tracking-wide text-amber-900 uppercase dark:text-amber-300">
                                When you review code, ask:
                            </p>
                            <ul className="grid list-disc gap-1 pl-5 text-sm">
                                {lesson.check.map((line) => (
                                    <li key={line}>{renderInlineCode(line)}</li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </Section>

                {lesson.recall && lesson.recall.length > 0 && (
                    <Section
                        id="recall"
                        step={step('recall')}
                        title="Answer from memory"
                        summary="Answer each one in your head, then check."
                    >
                        <RecallList items={lesson.recall} />
                    </Section>
                )}

                <Section
                    id="practice"
                    step={step('practice')}
                    title={lesson.task ? 'Practice (optional)' : 'Try it'}
                    summary={lesson.task}
                >
                    {lesson.task && <Exercise lesson={lesson} />}
                    {lesson.change && (
                        <div className="grid gap-2 rounded-xl border bg-card p-4 shadow-sm">
                            <p className="text-sm font-medium">
                                Try it in Shipyard: {renderInlineCode(lesson.change.title)}
                            </p>
                            <ol className="grid list-decimal gap-1 pl-5 text-sm text-muted-foreground">
                                {lesson.change.steps.map((line) => (
                                    <li key={line}>{renderInlineCode(line)}</li>
                                ))}
                            </ol>
                        </div>
                    )}
                    <TutorPrompt title={lesson.title} />
                </Section>

                <Section id="teach-back" step={step('teach-back')} title="Teach it back" summary={lesson.teach}>
                    <TeachBack lesson={lesson} onMasterAndContinue={markMasteredAndContinue} nextTitle={next?.title} />
                </Section>

                <nav aria-label="Lessons" className="grid grid-cols-1 gap-3 border-t pt-5 sm:grid-cols-2">
                    {previous ? (
                        <PageLink
                            href={`/language/${previous.id}`}
                            className="group flex items-center gap-3 rounded-xl border bg-card p-4 shadow-sm transition-colors hover:bg-accent"
                        >
                            <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5" />
                            <span className="min-w-0">
                                <span className="block text-xs text-muted-foreground">Previous lesson</span>
                                <span className="block truncate font-medium">{previous.title}</span>
                            </span>
                        </PageLink>
                    ) : (
                        <div />
                    )}
                    <PageLink
                        href={next ? `/language/${next.id}` : '/tours'}
                        className="group flex items-center justify-end gap-3 rounded-xl border border-violet-200 bg-violet-50/50 p-4 text-right shadow-sm transition-colors hover:bg-violet-100/70 dark:border-violet-900 dark:bg-violet-950/30 dark:hover:bg-violet-950/60"
                    >
                        <span className="min-w-0">
                            <span className="block text-xs text-muted-foreground">
                                {next ? 'Next lesson' : 'Finish course'}
                            </span>
                            <span className="block truncate font-medium">{next?.title ?? 'Code tours'}</span>
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-violet-600 transition-transform group-hover:translate-x-0.5 dark:text-violet-400" />
                    </PageLink>
                </nav>
            </div>

            <aside className="sticky top-6 hidden max-h-[calc(100vh-3rem)] flex-col gap-5 overflow-y-auto xl:flex">
                <div className="grid gap-2 rounded-xl border bg-card p-3.5 shadow-sm">
                    <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        On this page
                    </p>
                    <nav aria-label="Lesson sections" className="grid gap-0.5 text-xs">
                        {outline.map((item, i) => (
                            <a
                                key={item.id}
                                href={`#${item.id}`}
                                className="flex items-center gap-2 rounded-md px-2 py-1.5 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                            >
                                <span className="w-4 text-[10px] tabular-nums opacity-60">{i + 1}.</span>
                                <span>{item.label}</span>
                            </a>
                        ))}
                    </nav>
                </div>

                <div className="grid gap-3 rounded-xl border bg-card p-3.5 shadow-sm">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                            Course lessons
                        </p>
                        <span className="flex items-center gap-2 text-[11px] text-muted-foreground">
                            <PageLink href="/language?tab=syntax" className="underline hover:text-foreground">
                                Syntax
                            </PageLink>
                            <PageLink href="/language" className="underline hover:text-foreground">
                                Overview
                            </PageLink>
                        </span>
                    </div>
                    <CourseLessonList activeId={lesson.id} />
                </div>
            </aside>

            <Sheet open={tocOpen} onOpenChange={setTocOpen}>
                <SheetContent className="w-full gap-0 sm:max-w-sm">
                    <SheetHeader className="border-b px-5 py-4">
                        <SheetTitle>Course lessons</SheetTitle>
                    </SheetHeader>
                    <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
                        <CourseLessonList activeId={lesson.id} onSelect={() => setTocOpen(false)} />
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    );
}

function CourseLessonList({ activeId, onSelect }: { activeId: string; onSelect?: () => void }) {
    const { lesson: progressOf } = useProgress();

    return (
        <div className="grid gap-4">
            {parts.map((part) => (
                <div key={part.id} className="grid gap-1">
                    <p className="px-1.5 text-[11px] font-semibold text-muted-foreground">{part.title}</p>
                    <ol className="grid gap-0.5">
                        {part.lessons.map((item) => {
                            const active = item.id === activeId;
                            const status = progressOf(item.id).status;
                            return (
                                <li key={item.id}>
                                    <PageLink
                                        href={`/language/${item.id}`}
                                        onClick={onSelect}
                                        aria-current={active ? 'page' : undefined}
                                        className={cn(
                                            'flex items-center gap-2 rounded-md px-2 py-1.5 text-xs transition-colors hover:bg-accent',
                                            active
                                                ? 'bg-violet-50 font-medium text-violet-900 dark:bg-violet-950/60 dark:text-violet-200'
                                                : 'text-muted-foreground hover:text-foreground',
                                        )}
                                    >
                                        <StatusIcon status={status} className="size-3.5 shrink-0" />
                                        <span className="truncate">{item.title}</span>
                                    </PageLink>
                                </li>
                            );
                        })}
                    </ol>
                </div>
            ))}
        </div>
    );
}

function Section({
    id,
    step,
    title,
    summary,
    children,
}: {
    id: string;
    step: number;
    title: string;
    summary?: string;
    children: ReactNode;
}) {
    return (
        <section id={id} className="grid scroll-mt-20 grid-cols-1 gap-3">
            <div>
                <h2 className="flex items-center gap-2 text-lg font-semibold">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-semibold text-violet-700 tabular-nums dark:bg-violet-950 dark:text-violet-300">
                        {step}
                    </span>
                    {title}
                </h2>
                {summary && <p className="mt-1 text-sm text-muted-foreground">{renderInlineCode(summary)}</p>}
            </div>
            {children}
        </section>
    );
}

function HubLinks({ ids }: { ids: string[] }) {
    return (
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>Also used in the Learning hub:</span>
            {ids.map((id) => (
                <Badge key={id} variant="outline" render={<PageLink href={`/learn?topic=${id}`} />}>
                    {topicById.get(id)?.title ?? id}
                </Badge>
            ))}
        </div>
    );
}

function Comparison({ title, children }: { title: string; children: string }) {
    return (
        <div className="rounded-xl border bg-card p-3.5 shadow-sm">
            <dt className="font-medium">{title}</dt>
            <dd className="mt-1 text-muted-foreground">{renderInlineCode(children)}</dd>
        </div>
    );
}

function Predict({ lesson }: { lesson: Lesson }) {
    const [prediction, setPrediction] = useState<Prediction | null | 'missing'>(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        let cancelled = false;
        void loadPrediction(lesson.id).then((loaded) => {
            if (!cancelled) setPrediction(loaded ?? 'missing');
        });
        return () => {
            cancelled = true;
        };
    }, [lesson.id]);

    if (prediction === null) return <div className="h-32 animate-pulse rounded-lg bg-muted" />;
    if (prediction === 'missing') {
        return <p className="text-sm text-muted-foreground">The example’s source isn’t available in this build.</p>;
    }

    return (
        <>
            <Code code={prediction.code} />
            <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
                    {open ? (
                        <>
                            <EyeOff /> Hide the output
                        </>
                    ) : (
                        <>
                            <Eye /> Show the output
                        </>
                    )}
                </Button>
            </div>
            {open && (
                <div className="grid gap-3 rounded-xl border border-violet-200 bg-violet-50/40 p-4 dark:border-violet-900/60 dark:bg-violet-950/20">
                    <Code code={prediction.output} language="text" />
                    <p className="text-sm">{renderInlineCode(lesson.predictWhy)}</p>
                </div>
            )}
        </>
    );
}

function Exercise({ lesson }: { lesson: Lesson }) {
    const [hints, setHints] = useState(0);
    const [solved, setSolved] = useState(false);
    const command = `go test -C learn ${lesson.race ? '-race ' : ''}./${lesson.id}`;
    const allHints = lesson.hints ?? [];

    return (
        <>
            <p className="text-sm">
                Edit the file below in your editor, then run this in the project folder until it passes:
            </p>
            <div className="flex items-center gap-2">
                <div className="min-w-0 flex-1">
                    <Code code={command} language="text" copyable={false} />
                </div>
                <CopyButton text={command} label="Copy the command" />
            </div>
            <CodeBlock codeRef={fileRef(`learn/${lesson.id}/exercise.go`)} />
            {hints > 0 && (
                <div className="grid gap-2 rounded-xl border bg-muted/40 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                        <Lightbulb className="size-3.5 text-amber-500" /> Hints ({hints} of {allHints.length})
                    </p>
                    <ol className="grid list-decimal gap-1.5 pl-5 text-sm">
                        {allHints.slice(0, hints).map((hint) => (
                            <li key={hint}>{renderInlineCode(hint)}</li>
                        ))}
                    </ol>
                </div>
            )}
            <div className="flex flex-wrap gap-2">
                {hints < allHints.length && (
                    <Button variant="outline" size="sm" onClick={() => setHints(hints + 1)}>
                        <Lightbulb /> Give me a hint ({hints + 1}/{allHints.length})
                    </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => setSolved((v) => !v)}>
                    {solved ? (
                        <>
                            <EyeOff /> Hide solution
                        </>
                    ) : (
                        <>
                            <Eye /> Show one solution
                        </>
                    )}
                </Button>
            </div>
            {solved && <CodeBlock codeRef={fileRef(`learn/${lesson.id}/solution.go`)} />}
        </>
    );
}

const fileRefs = new Map<string, Lesson['ref']>();

function fileRef(path: string): Lesson['ref'] {
    const ref = fileRefs.get(path) ?? { path, anchor: 'package ', lines: 70 };
    fileRefs.set(path, ref);
    return ref;
}

function TeachBack({
    lesson,
    onMasterAndContinue,
    nextTitle,
}: {
    lesson: Lesson;
    onMasterAndContinue: () => void;
    nextTitle?: string;
}) {
    const { lesson: progressOf, updateLesson } = useProgress();
    const progress = progressOf(lesson.id);

    const note = () =>
        [
            `Date / module / topic: ${new Date().toISOString().slice(0, 10)} / ${partOf(lesson.id)?.title} / ${lesson.title}`,
            `What I can independently explain: ${progress.note}`,
            'Misconception / unresolved issue:',
            `Code or test evidence: ${lesson.task ? `learn/${lesson.id}/exercise.go` : 'predictions in this lesson'}`,
            `Confidence (1–5): ${progress.confidence ?? ''}`,
            `Next review question: ${lesson.teach}`,
        ].join('\n');

    return (
        <div className="grid gap-4 rounded-xl border bg-card p-5 shadow-sm">
            <div className="grid gap-1.5">
                <div className="flex items-center justify-between gap-2">
                    <Label htmlFor="note">In your own words, without looking</Label>
                    {progress.updatedAt && <span className="text-xs text-muted-foreground">Saved locally</span>}
                </div>
                <Textarea
                    id="note"
                    rows={4}
                    placeholder="Explain the key rule, trade-off, or failure mode from memory…"
                    value={progress.note}
                    onChange={(event) =>
                        updateLesson(lesson.id, {
                            note: event.target.value,
                            status: progress.status === 'Not started' ? 'Learning' : progress.status,
                        })
                    }
                />
            </div>
            <Choice
                label="Status"
                options={statuses}
                value={progress.status}
                onChoose={(status) => updateLesson(lesson.id, { status })}
            />
            <Choice
                label="Confidence"
                options={[1, 2, 3, 4, 5]}
                value={progress.confidence}
                onChoose={(confidence) => updateLesson(lesson.id, { confidence })}
            />
            <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-3">
                <div className="flex flex-wrap items-center gap-2">
                    <CopyButton text={note} label="Copy as a session note" showLabel />
                    {progress.status !== 'Mastered' && (
                        <Button size="sm" onClick={onMasterAndContinue}>
                            <CheckCircle2 /> Mark Mastered {nextTitle ? `& Next` : `& Finish`}
                        </Button>
                    )}
                </div>
                <p className="text-xs text-muted-foreground">
                    Saved in this browser only. Choose Mastered after passing the exercise and explaining it unaided.
                </p>
            </div>
        </div>
    );
}

function Choice<T extends string | number>({
    label,
    options,
    value,
    onChoose,
}: {
    label: string;
    options: readonly T[];
    value: T | null;
    onChoose: (option: T) => void;
}) {
    return (
        <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1.5">
            <span className="w-24 text-sm font-medium">{label}</span>
            {options.map((option) => (
                <Button
                    key={option}
                    size="sm"
                    variant={option === value ? 'default' : 'outline'}
                    aria-pressed={option === value}
                    onClick={() => onChoose(option)}
                >
                    {option}
                </Button>
            ))}
        </div>
    );
}

function CopyButton({
    text,
    label,
    showLabel = false,
}: {
    text: string | (() => string);
    label: string;
    showLabel?: boolean;
}) {
    const [copied, setCopied] = useState(false);

    const copy = () =>
        void navigator.clipboard?.writeText(typeof text === 'string' ? text : text()).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });

    return (
        <Button variant="outline" size={showLabel ? 'sm' : 'icon'} aria-label={label} onClick={copy}>
            {copied ? <Check className="text-emerald-600 dark:text-emerald-400" /> : <Copy />}{' '}
            {showLabel && (copied ? 'Copied' : label)}
        </Button>
    );
}
