import { Link, usePage } from '@inertiajs/react';
import { BookOpenIcon, Code2Icon, ExternalLinkIcon, GraduationCapIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { LESSONS, type CodeRef, type Lesson } from '@/learn/lessons';
import type { SharedProps } from '@/types/shipyard';

interface SourceResponse {
    file: string;
    start: number;
    end: number;
    total_lines: number;
    code: string;
}

export function SourceSnippetViewer({ codeRef }: { codeRef: CodeRef }) {
    const [data, setData] = useState<SourceResponse | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        const params = new URLSearchParams({
            file: codeRef.file,
            start: String(codeRef.start),
            end: String(codeRef.end),
        });
        fetch(`/learn/source?${params.toString()}`, {
            headers: { Accept: 'application/json' },
        })
            .then((res) => (res.ok ? (res.json() as Promise<SourceResponse>) : null))
            .then((json) => {
                if (!cancelled) {
                    setData(json);
                    setLoading(false);
                }
            })
            .catch(() => {
                if (!cancelled) {
                    setData(null);
                    setLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [codeRef.file, codeRef.start, codeRef.end]);

    return (
        <div className="flex flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-medium">
                    <Code2Icon className="size-3.5 text-muted-foreground" />
                    <span>{codeRef.label}</span>
                </div>
                <Badge variant="outline" className="font-mono text-[11px]">
                    {codeRef.file}:{codeRef.start}-{codeRef.end}
                </Badge>
            </div>
            {loading ? (
                <div className="flex flex-col gap-1.5 py-2">
                    <Skeleton className="h-3.5 w-3/4" />
                    <Skeleton className="h-3.5 w-full" />
                    <Skeleton className="h-3.5 w-5/6" />
                </div>
            ) : data ? (
                <ScrollArea className="max-h-72 rounded-md border border-border bg-background">
                    <pre className="p-3 font-mono text-xs leading-relaxed">
                        {data.code.split('\n').map((line, idx) => (
                            <div key={idx} className="flex gap-3">
                                <span className="w-8 shrink-0 select-none text-right text-muted-foreground/60">
                                    {data.start + idx}
                                </span>
                                <span className="whitespace-pre">{line}</span>
                            </div>
                        ))}
                    </pre>
                </ScrollArea>
            ) : (
                <p className="text-xs text-muted-foreground">Source snippet unavailable.</p>
            )}
        </div>
    );
}

export function LearnBadge({ lessonId, label }: { lessonId: string; label?: string }) {
    const { auth } = usePage<SharedProps>().props;
    const enabled = auth.preferences?.learning_mode ?? false;
    const lesson: Lesson | undefined = LESSONS[lessonId];
    const [open, setOpen] = useState(false);

    if (!enabled || !lesson) {
        return null;
    }

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="xs"
                        className="border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/20 dark:text-amber-300"
                    />
                }
            >
                <GraduationCapIcon data-icon="inline-start" />
                {label ?? 'How this works'}
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-xl">
                <SheetHeader>
                    <div className="flex items-center gap-2">
                        <Badge variant="secondary">{lesson.category}</Badge>
                        <Badge variant="outline" className="font-mono text-[11px]">
                            go.laravel.com@v0.1.0
                        </Badge>
                    </div>
                    <SheetTitle>{lesson.title}</SheetTitle>
                    <SheetDescription>{lesson.summary}</SheetDescription>
                </SheetHeader>

                <ScrollArea className="flex-1 px-4 pb-6">
                    <div className="flex flex-col gap-4">
                        <div className="flex flex-wrap gap-1.5">
                            {lesson.concepts.map((concept) => (
                                <Badge key={concept} variant="outline" className="font-mono text-[11px]">
                                    {concept}
                                </Badge>
                            ))}
                        </div>

                        <Separator />

                        <div className="flex flex-col gap-3">
                            {open &&
                                lesson.refs.map((ref) => (
                                    <SourceSnippetViewer key={`${ref.file}:${ref.start}`} codeRef={ref} />
                                ))}
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between gap-2 pt-1">
                            <Button variant="outline" size="sm" render={<Link href="/learn" />}>
                                <BookOpenIcon data-icon="inline-start" />
                                Full Feature Matrix
                            </Button>
                            <Button variant="ghost" size="sm" render={<Link href="/compare" />}>
                                PHP vs Go
                                <ExternalLinkIcon data-icon="inline-end" />
                            </Button>
                        </div>
                    </div>
                </ScrollArea>
            </SheetContent>
        </Sheet>
    );
}
