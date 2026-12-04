import { router, usePage } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, GraduationCap, Languages, Route } from 'lucide-react';
import { useState } from 'react';

import { PageHeader } from '@/components/PageHeader';
import { PageLink } from '@/components/PageLink';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CodeBlock, renderInlineCode } from '@/learn/CodeDrawer';
import { LessonLinks } from '@/learn/course/parts';
import { tourById, tours, type TourStop } from '@/learn/course/tours';

export default function ToursIndex() {
    const { url } = usePage();
    const params = new URLSearchParams(url.split('?')[1]);
    const tour = tourById.get(params.get('tour') ?? '') ?? tours[0];
    const [revealed, setRevealed] = useState<Record<string, boolean>>({});

    const tourIndex = tours.indexOf(tour);
    const previousTour = tours[tourIndex - 1];
    const nextTour = tours[tourIndex + 1];

    const selectTour = (id: string) =>
        router.replace({ url: `/tours?tour=${id}`, preserveScroll: false, preserveState: true });

    const stopKey = (index: number) => `${tour.id}-${index}`;
    const openCount = tour.stops.filter((_, i) => revealed[stopKey(i)]).length;
    const allOpen = openCount === tour.stops.length;

    const toggleAll = () => {
        setRevealed((current) => {
            const next = { ...current };
            for (let i = 0; i < tour.stops.length; i++) {
                next[stopKey(i)] = !allOpen;
            }
            return next;
        });
    };

    const toggleStop = (index: number) => {
        const key = stopKey(index);
        setRevealed((current) => ({ ...current, [key]: !current[key] }));
    };

    return (
        <div className="grid max-w-4xl grid-cols-1 gap-6">
            <PageHeader
                title={
                    <span className="inline-flex items-center gap-2">
                        <Route className="size-7 text-violet-600" /> Code tours
                    </span>
                }
                description="Follow a real feature file by file. Answer each question before you reveal it."
                actions={
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/language" />}>
                            <Languages /> Go course
                        </Button>
                        <Button variant="outline" nativeButton={false} render={<PageLink href="/learn" />}>
                            <GraduationCap /> Learning hub
                        </Button>
                    </div>
                }
            />

            <nav aria-label="Tours" className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {tours.map((item) => {
                    const active = item === tour;
                    return (
                        <Button
                            key={item.id}
                            variant={active ? 'default' : 'outline'}
                            aria-pressed={active}
                            onClick={() => selectTour(item.id)}
                            className="h-auto justify-between gap-2 py-2.5 text-left whitespace-normal"
                        >
                            <span className="font-medium">{item.title}</span>
                            <span className="shrink-0 text-xs tabular-nums opacity-75">{item.stops.length} stops</span>
                        </Button>
                    );
                })}
            </nav>

            <section className="grid gap-3 rounded-xl border bg-card p-4 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="grid gap-1">
                        <h2 className="font-semibold">{tour.title}</h2>
                        <p className="text-sm text-muted-foreground">{tour.summary}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                        <Badge variant="secondary" className="tabular-nums">
                            {openCount} / {tour.stops.length} checked
                        </Badge>
                        <Button variant="outline" size="sm" onClick={toggleAll}>
                            {allOpen ? (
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
                <nav aria-label="Tour stops" className="flex flex-wrap gap-1.5 border-t pt-3">
                    {tour.stops.map((stop, index) => (
                        <Button
                            key={stopKey(index)}
                            variant="outline"
                            size="sm"
                            className="h-7 px-2.5 text-xs"
                            nativeButton={false}
                            render={<a href={`#stop-${index + 1}`} />}
                        >
                            <span className="tabular-nums opacity-60">{index + 1}.</span> {stop.title}
                        </Button>
                    ))}
                </nav>
            </section>

            <ol className="relative grid grid-cols-1 gap-8 before:absolute before:top-4 before:bottom-4 before:left-3.5 before:w-px before:bg-border">
                {tour.stops.map((stop, index) => (
                    <Stop
                        key={stopKey(index)}
                        stop={stop}
                        number={index + 1}
                        open={Boolean(revealed[stopKey(index)])}
                        onToggle={() => toggleStop(index)}
                    />
                ))}
            </ol>

            <nav aria-label="Tour navigation" className="flex flex-wrap justify-between gap-2 border-t pt-4">
                {previousTour ? (
                    <Button variant="outline" onClick={() => selectTour(previousTour.id)}>
                        <ArrowLeft /> {previousTour.title}
                    </Button>
                ) : (
                    <span />
                )}
                {nextTour ? (
                    <Button onClick={() => selectTour(nextTour.id)}>
                        Next tour: {nextTour.title} <ArrowRight />
                    </Button>
                ) : (
                    <Button nativeButton={false} render={<PageLink href="/language" />}>
                        Back to Go course <ArrowRight />
                    </Button>
                )}
            </nav>
        </div>
    );
}

function Stop({
    stop,
    number,
    open,
    onToggle,
}: {
    stop: TourStop;
    number: number;
    open: boolean;
    onToggle: () => void;
}) {
    return (
        <li id={`stop-${number}`} className="relative grid scroll-mt-20 grid-cols-1 gap-3 pl-10">
            <span className="absolute top-0.5 left-0 flex size-7 items-center justify-center rounded-full border bg-background text-xs font-semibold text-violet-700 tabular-nums shadow-xs dark:text-violet-300">
                {number}
            </span>
            <h3 className="text-lg font-semibold">{stop.title}</h3>
            <p className="text-sm text-muted-foreground">{renderInlineCode(stop.text)}</p>
            <CodeBlock codeRef={stop.ref} />
            <div className="grid gap-2.5 rounded-xl border bg-card p-4 shadow-sm">
                <p className="text-sm font-medium">{renderInlineCode(stop.question)}</p>
                {open && (
                    <p className="rounded-lg border border-violet-200 bg-violet-50/60 p-3 text-sm dark:border-violet-900 dark:bg-violet-950/30">
                        {renderInlineCode(stop.answer)}
                    </p>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <Button variant="outline" size="sm" onClick={onToggle}>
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
                    {stop.lessons.length > 0 && <LessonLinks ids={stop.lessons} />}
                </div>
            </div>
        </li>
    );
}
