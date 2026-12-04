import type { CodeRef } from '../source';

/** One row of “Next to what you know”. */
export interface Comparison {
    topic: string;
    php: string;
    js: string;
    go: string;
}

/**
 * A multiple-choice prediction. The code is the `example` function in `learn/<lesson>/quiz_test.go`,
 * so `go test` checks its output and `npm run check:learning` checks that `options[answer]` equals it.
 */
export interface Quiz {
    question: string;
    example: string;
    options: string[];
    answer: number;
    why: string;
}

/**
 * Code that fails, with the message Go 1.27 really prints. `npm run check:learning` builds or runs
 * `code` and checks that the output still contains `error`.
 */
export interface Broken {
    code: string;
    kind: 'compile' | 'vet' | 'runtime';
    error: string;
    meaning: string;
    fixes: { title: string; code: string; when: string }[];
}

/** A step-through picture: boxes for variables, memory or goroutines. */
export interface Diagram {
    caption: string;
    steps: { code: string; note: string; columns: { title: string; boxes: Box[] }[] }[];
}

export interface Box {
    name: string;
    value: string;
    /** `shared` points at the same data as another box, `gone` no longer exists or is blocked. */
    kind: 'value' | 'shared' | 'pointer' | 'gone' | 'running';
}

export interface Lesson {
    id: string;
    title: string;
    /** The question to ask yourself while reading code. */
    question: string;
    idea: string;
    why: string;
    model: string[];
    php: string;
    node: string;
    compare?: Comparison[];
    diagram?: Diagram;
    failure: string;
    example: string;
    predictWhy: string;
    quiz?: Quiz[];
    broken?: Broken;
    ref: CodeRef;
    /** Learning hub topics that use this idea. */
    hub?: string[];
    check: string[];
    recall?: { question: string; answer: string }[];
    /** Lessons without `task` have no exercise package, only predictions. */
    task?: string;
    hints?: string[];
    /** A small change to Shipyard itself. */
    change?: { title: string; steps: string[] };
    teach: string;
    race?: boolean;
    /** On the reader track: enough to read this app’s code. */
    reader?: boolean;
}

export interface Part {
    id: string;
    title: string;
    summary: string;
    lessons: Lesson[];
}
