export interface DiagnosticQuestion {
    id: string;
    question: string;
    lessons: string[];
}

// Lessons are listed where the course answers the question; the rest belong to later stages...
export const diagnostic: DiagnosticQuestion[] = [
    {
        id: 'q1',
        question: 'What does passing by value mean when a function mutates through a pointer or slice?',
        lessons: ['pointers', 'copying'],
    },
    { id: 'q2', question: 'How are slice length, capacity and backing arrays related?', lessons: ['slices'] },
    { id: 'q3', question: 'Why can an interface containing a typed nil pointer be non-nil?', lessons: ['interfaces'] },
    { id: 'q4', question: 'What is the difference between concurrency and parallelism?', lessons: ['goroutines'] },
    { id: 'q5', question: 'When is a mutex preferable to a channel?', lessons: ['mutexes'] },
    { id: 'q6', question: 'What causes goroutine leaks?', lessons: ['goroutines', 'channels', 'selects'] },
    { id: 'q7', question: 'What does context cancellation actually do?', lessons: ['contexts'] },
    { id: 'q8', question: 'How can a service guarantee idempotent order creation across retries?', lessons: [] },
    { id: 'q9', question: 'How do you distinguish CPU, GC, database and contention bottlenecks?', lessons: [] },
    { id: 'q10', question: 'What responsibilities belong at an AI agent’s tool-execution boundary?', lessons: [] },
];

export interface Stage {
    number: number;
    title: string;
    proof: string;
    here: string;
    coverage: 'course' | 'partly' | 'outside';
}

export const stages: Stage[] = [
    {
        number: 0,
        title: 'Diagnostic and tooling',
        proof: 'Read and critique a small service',
        here: 'The diagnostic above and the Reading Go part',
        coverage: 'course',
    },
    {
        number: 1,
        title: 'Types, values and memory',
        proof: 'Predict aliasing and mutation',
        here: 'Data and memory',
        coverage: 'course',
    },
    {
        number: 2,
        title: 'Interfaces and errors',
        proof: 'Refactor a service with idiomatic boundaries',
        here: 'Behavior, Failure and Bigger tools',
        coverage: 'course',
    },
    {
        number: 3,
        title: 'Runtime and concurrency',
        proof: 'Build a bounded worker pipeline',
        here: 'Concurrency, ending with that pipeline. Atomics and scheduler details are only introduced',
        coverage: 'course',
    },
    {
        number: 4,
        title: 'HTTP and APIs',
        proof: 'Create a production-grade REST API',
        here: 'Read routes, handlers and middleware. Build one with plain `net/http` elsewhere',
        coverage: 'partly',
    },
    {
        number: 5,
        title: 'PostgreSQL and consistency',
        proof: 'Order workflow with safe retries',
        here: 'Transactions and queries, on SQLite. No pooling, isolation or idempotency keys',
        coverage: 'partly',
    },
    {
        number: 6,
        title: 'Architecture and microservices',
        proof: 'Split an API with justified boundaries',
        here: 'Package boundaries, queues and events in one app',
        coverage: 'partly',
    },
    {
        number: 7,
        title: 'Testing and security',
        proof: 'Harden an API under fault injection',
        here: 'Table and feature tests, policies. No fuzzing or benchmarks',
        coverage: 'partly',
    },
    {
        number: 8,
        title: 'Performance and internals',
        proof: 'Profile and prove an optimization',
        here: 'Use `pprof` and benchmarks in a separate lab',
        coverage: 'outside',
    },
    {
        number: 9,
        title: 'CLI and systems programming',
        proof: 'Build an operational CLI',
        here: 'Read the app’s console commands, then build your own',
        coverage: 'partly',
    },
    {
        number: 10,
        title: 'Cloud-native production',
        proof: 'Deploy a Go service',
        here: 'The Dockerfile and Compose stack are a start',
        coverage: 'partly',
    },
    {
        number: 11,
        title: 'Go AI agents and RAG',
        proof: 'Auditable research agent',
        here: 'A separate project',
        coverage: 'outside',
    },
    {
        number: 12,
        title: 'Production capstone',
        proof: 'Service, worker, CLI and AI feature',
        here: 'A separate project',
        coverage: 'outside',
    },
];
