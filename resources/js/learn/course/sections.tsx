import { AlertOctagon, Bot, Check, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, Wrench, X } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

import { renderInlineCode } from '../CodeDrawer';
import { Code } from './parts';
import { loadQuiz, type Prediction } from './predict';
import type { Box, Broken, Comparison, Diagram, Quiz } from './types';

export function CompareTable({ rows }: { rows: Comparison[] }) {
    return (
        <div className="overflow-x-auto rounded-xl border bg-card shadow-sm">
            <table className="w-full min-w-[36rem] text-left text-sm">
                <thead className="border-b bg-muted/40 text-xs text-muted-foreground">
                    <tr>
                        <th className="w-32 px-3 py-2 font-medium" />
                        <th className="px-3 py-2 font-medium">PHP</th>
                        <th className="px-3 py-2 font-medium">JavaScript</th>
                        <th className="px-3 py-2 font-medium text-violet-700 dark:text-violet-300">Go</th>
                    </tr>
                </thead>
                <tbody className="divide-y">
                    {rows.map((row) => (
                        <tr key={row.topic} className="align-top">
                            <th scope="row" className="px-3 py-2 font-medium">
                                {row.topic}
                            </th>
                            <td className="px-3 py-2 text-muted-foreground">{renderInlineCode(row.php)}</td>
                            <td className="px-3 py-2 text-muted-foreground">{renderInlineCode(row.js)}</td>
                            <td className="bg-violet-50/40 px-3 py-2 dark:bg-violet-950/20">
                                {renderInlineCode(row.go)}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}

const boxTone: Record<Box['kind'], string> = {
    value: 'border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900',
    shared: 'border-violet-300 bg-violet-50 dark:border-violet-800 dark:bg-violet-950/40',
    pointer: 'border-sky-300 bg-sky-50 dark:border-sky-800 dark:bg-sky-950/40',
    running: 'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
    gone: 'border-dashed border-zinc-300 bg-zinc-50 text-muted-foreground line-through dark:border-zinc-700 dark:bg-zinc-900/40',
};

const legend: { kind: Box['kind']; label: string }[] = [
    { kind: 'value', label: 'its own value' },
    { kind: 'shared', label: 'shares data' },
    { kind: 'pointer', label: 'an address' },
    { kind: 'running', label: 'running' },
    { kind: 'gone', label: 'gone or waiting' },
];

export function DiagramStepper({ diagram }: { diagram: Diagram }) {
    const [index, setIndex] = useState(0);
    const step = diagram.steps[index];
    const kinds = new Set(diagram.steps.flatMap((s) => s.columns.flatMap((c) => c.boxes.map((b) => b.kind))));

    return (
        <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-medium">{diagram.caption}</p>
                <div className="flex items-center gap-1">
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-7"
                        aria-label="Previous step"
                        disabled={index === 0}
                        onClick={() => setIndex(index - 1)}
                    >
                        <ChevronLeft />
                    </Button>
                    <span className="w-14 text-center text-xs text-muted-foreground tabular-nums">
                        {index + 1} / {diagram.steps.length}
                    </span>
                    <Button
                        variant="outline"
                        size="icon"
                        className="size-7"
                        aria-label="Next step"
                        disabled={index === diagram.steps.length - 1}
                        onClick={() => setIndex(index + 1)}
                    >
                        <ChevronRight />
                    </Button>
                </div>
            </div>
            <Code code={step.code} copyable={false} />
            <div className="grid gap-3 sm:grid-cols-2" aria-live="polite">
                {step.columns.map((column) => (
                    <div key={column.title} className="grid content-start gap-2 rounded-lg border bg-muted/30 p-3">
                        <p className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                            {column.title}
                        </p>
                        {column.boxes.length === 0 && <p className="text-xs text-muted-foreground">nothing yet</p>}
                        {column.boxes.map((box) => (
                            <div
                                key={box.name}
                                className={cn('rounded-md border px-2.5 py-1.5 font-mono text-xs', boxTone[box.kind])}
                            >
                                <span className="font-semibold">{box.name}</span>
                                <span className="text-muted-foreground"> · </span>
                                <span>{box.value}</span>
                            </div>
                        ))}
                    </div>
                ))}
            </div>
            <p className="text-sm">{renderInlineCode(step.note)}</p>
            <div className="flex flex-wrap gap-2 border-t pt-2">
                {legend
                    .filter(({ kind }) => kinds.has(kind))
                    .map(({ kind, label }) => (
                        <span key={kind} className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className={cn('size-3 rounded-sm border', boxTone[kind])} /> {label}
                        </span>
                    ))}
            </div>
        </div>
    );
}

export function QuizList({ lessonId, quiz }: { lessonId: string; quiz: Quiz[] }) {
    return (
        <div className="grid gap-4">
            {quiz.map((item, index) => (
                <QuizCard key={item.example} lessonId={lessonId} item={item} number={index + 1} />
            ))}
        </div>
    );
}

function QuizCard({ lessonId, item, number }: { lessonId: string; item: Quiz; number: number }) {
    const [program, setProgram] = useState<Prediction | null | 'missing'>(null);
    const [chosen, setChosen] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;
        void loadQuiz(lessonId, item.example).then((loaded) => {
            if (!cancelled) setProgram(loaded ?? 'missing');
        });
        return () => {
            cancelled = true;
        };
    }, [lessonId, item.example]);

    const answered = chosen !== null;

    return (
        <div className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
            <p className="text-sm font-medium">
                <span className="mr-2 text-muted-foreground tabular-nums">{number}.</span>
                {renderInlineCode(item.question)}
            </p>
            {program === null && <div className="h-24 animate-pulse rounded-lg bg-muted" />}
            {program === 'missing' && (
                <p className="text-sm text-muted-foreground">The example’s source isn’t available in this build.</p>
            )}
            {program && program !== 'missing' && <Code code={program.code} />}
            <div role="radiogroup" aria-label="Answers" className="grid gap-2">
                {item.options.map((option, index) => {
                    const right = index === item.answer;
                    return (
                        <button
                            key={option}
                            type="button"
                            role="radio"
                            aria-checked={chosen === index}
                            disabled={answered}
                            onClick={() => setChosen(index)}
                            className={cn(
                                'flex items-start gap-2 rounded-lg border px-3 py-2 text-left font-mono text-xs whitespace-pre-wrap transition-colors',
                                !answered && 'hover:bg-accent',
                                answered &&
                                    right &&
                                    'border-emerald-300 bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/40',
                                answered &&
                                    chosen === index &&
                                    !right &&
                                    'border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
                            )}
                        >
                            {answered && right && <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />}
                            {answered && chosen === index && !right && (
                                <X className="mt-0.5 size-3.5 shrink-0 text-red-600" />
                            )}
                            <span>{option}</span>
                        </button>
                    );
                })}
            </div>
            {answered && (
                <div className="flex flex-wrap items-start justify-between gap-2 rounded-lg bg-muted/50 p-3 text-sm">
                    <p>
                        <span className="font-medium">{chosen === item.answer ? 'Right. ' : 'Not quite. '}</span>
                        {renderInlineCode(item.why)}
                    </p>
                    <Button variant="ghost" size="sm" onClick={() => setChosen(null)}>
                        Try again
                    </Button>
                </div>
            )}
        </div>
    );
}

const kindLabel: Record<Broken['kind'], string> = {
    compile: 'go build says',
    vet: 'go vet says',
    runtime: 'when it runs',
};

export function BrokenCode({ broken }: { broken: Broken }) {
    const [open, setOpen] = useState(false);

    return (
        <div className="grid gap-3">
            <Code code={broken.code} />
            <Button variant="outline" size="sm" className="w-fit" onClick={() => setOpen((v) => !v)}>
                {open ? <EyeOff /> : <Eye />} {open ? 'Hide the answer' : 'Show what goes wrong'}
            </Button>
            {open && (
                <div className="grid gap-3">
                    <div className="grid gap-2 rounded-xl border border-red-200 bg-red-50/50 p-4 dark:border-red-900/60 dark:bg-red-950/20">
                        <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-red-800 uppercase dark:text-red-300">
                            <AlertOctagon className="size-3.5" /> {kindLabel[broken.kind]}
                        </p>
                        <pre className="overflow-x-auto font-mono text-xs whitespace-pre-wrap text-red-900 dark:text-red-200">
                            {broken.error}
                        </pre>
                        <p className="text-sm">{renderInlineCode(broken.meaning)}</p>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                        {broken.fixes.map((fix) => (
                            <div
                                key={fix.title}
                                className="grid content-start gap-2 rounded-xl border bg-card p-3 shadow-sm"
                            >
                                <p className="flex items-center gap-1.5 text-sm font-medium">
                                    <Wrench className="size-3.5 text-emerald-600" /> {fix.title}
                                </p>
                                <Code code={fix.code} copyable={false} />
                                <p className="text-xs text-muted-foreground">
                                    <span className="font-medium text-foreground">When: </span>
                                    {renderInlineCode(fix.when)}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}

export function RecallList({ items }: { items: { question: string; answer: string }[] }) {
    const [open, setOpen] = useState<Set<number>>(new Set());
    const toggle = (index: number) =>
        setOpen((current) => {
            const next = new Set(current);
            if (next.has(index)) next.delete(index);
            else next.add(index);
            return next;
        });

    return (
        <ol className="grid gap-2">
            {items.map((item, index) => (
                <li key={item.question} className="rounded-xl border bg-card p-3 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                        <p className="text-sm font-medium">{renderInlineCode(item.question)}</p>
                        <Button variant="ghost" size="sm" className="shrink-0" onClick={() => toggle(index)}>
                            {open.has(index) ? 'Hide' : 'Check'}
                        </Button>
                    </div>
                    {open.has(index) && (
                        <p className="mt-2 border-t pt-2 text-sm text-muted-foreground">
                            {renderInlineCode(item.answer)}
                        </p>
                    )}
                </li>
            ))}
        </ol>
    );
}

export function TutorPrompt({ title }: { title: string }) {
    const [copied, setCopied] = useState(false);
    const prompt = `I’m learning Go and doing the “${title}” lesson. Don’t give me the answer. I’ll paste my code or my explanation. Ask me one question at a time that leads me to the gap in my understanding, then wait for my reply.`;

    const copy = () =>
        void navigator.clipboard?.writeText(prompt).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        });

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed p-3">
            <p className="flex items-start gap-2 text-sm text-muted-foreground">
                <Bot className="mt-0.5 size-4 shrink-0" />
                Stuck? Ask an AI for a question, not for the answer.
            </p>
            <Button variant="outline" size="sm" onClick={copy}>
                {copied ? <Check className="text-emerald-600" /> : <Copy />} {copied ? 'Copied' : 'Copy tutor prompt'}
            </Button>
        </div>
    );
}

export function ReaderBadge() {
    return (
        <Badge
            variant="secondary"
            className="bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"
            title="On the reader track: enough to read this app’s code"
        >
            ★ Reader track
        </Badge>
    );
}
