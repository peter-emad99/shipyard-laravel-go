import { useCallback, useEffect, useState } from 'react';

export const statuses = ['Not started', 'Learning', 'Practicing', 'Review needed', 'Mastered'] as const;

export type Status = (typeof statuses)[number];

export interface LessonProgress {
    status: Status;
    confidence: number | null;
    note: string;
    updatedAt: string | null;
}

export interface Progress {
    lessons: Record<string, LessonProgress>;
    diagnostic: Record<string, string>;
}

const STORAGE_KEY = 'shipyard.go-course';
const REVIEW_AFTER = 7 * 24 * 60 * 60 * 1000;

export const blankLesson: LessonProgress = { status: 'Not started', confidence: null, note: '', updatedAt: null };

function read(): Progress {
    try {
        const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<Progress>;
        return { lessons: saved.lessons ?? {}, diagnostic: saved.diagnostic ?? {} };
    } catch {
        return { lessons: {}, diagnostic: {} };
    }
}

export function reviewDue(progress: LessonProgress): boolean {
    if (progress.status === 'Review needed') return true;
    if (progress.status === 'Not started' || !progress.updatedAt) return false;
    return Date.now() - Date.parse(progress.updatedAt) > REVIEW_AFTER;
}

export function useProgress() {
    const [progress, setProgress] = useState<Progress>({ lessons: {}, diagnostic: {} });

    useEffect(() => setProgress(read()), []);

    const save = useCallback((change: (current: Progress) => Progress) => {
        const next = change(read());
        setProgress(next);
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
        } catch {
            // Storage may be blocked in private browsing; progress still applies to this page.
        }
    }, []);

    const lesson = (id: string) => progress.lessons[id] ?? blankLesson;

    const updateLesson = (id: string, change: Partial<LessonProgress>) =>
        save((current) => ({
            ...current,
            lessons: {
                ...current.lessons,
                [id]: { ...blankLesson, ...current.lessons[id], ...change, updatedAt: new Date().toISOString() },
            },
        }));

    const answerDiagnostic = (id: string, answer: string) =>
        save((current) => ({ ...current, diagnostic: { ...current.diagnostic, [id]: answer } }));

    return { progress, lesson, updateLesson, answerDiagnostic };
}
