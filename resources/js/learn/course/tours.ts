import type { CodeRef } from '../source';

export interface TourStop {
    title: string;
    text: string;
    question: string;
    answer: string;
    lessons: string[];
    ref: CodeRef;
}

export interface Tour {
    id: string;
    title: string;
    summary: string;
    stops: TourStop[];
}

export const tours: Tour[] = [
    {
        id: 'create-task',
        title: 'Creating a task',
        summary: 'Follow one form from its route to the database, the listeners and the test.',
        stops: [
            {
                title: 'The route',
                text: 'The handler is passed as a value: `projecttasks.Store` without parentheses. Nothing looks it up by name.',
                question: 'What would happen if you mistyped Store here?',
                answer: 'The build would fail, because the package has no function with that name.',
                lessons: ['packages', 'functions'],
                ref: { path: 'routes/web.go', anchor: 'projecttasks.Store', lines: 2 },
            },
            {
                title: 'The form',
                text: 'A struct describes the input. `*int64` and `*date.Date` mean the user may leave them out. Rules point at fields with `&f.Title`.',
                question: 'Why does Rules have a pointer receiver?',
                answer: 'It takes the addresses of this form’s fields. With a value receiver those addresses would belong to a copy.',
                lessons: ['structs', 'pointers', 'methods'],
                ref: {
                    path: 'handlers/projecttasks/projecttasks.go',
                    anchor: 'type StoreTaskForm struct {',
                    lines: 32,
                },
            },
            {
                title: 'The handler',
                text: 'Load, authorize, check, validate, create, respond. Each step that can fail is checked before the next one.',
                question: 'In `ok, err := project.HasMember(...)`, which `err` is this?',
                answer: 'A new one inside the if block. It shadows the outer err, which is fine because it is handled right there.',
                lessons: ['errs', 'variables', 'generics'],
                ref: { path: 'handlers/projecttasks/projecttasks.go', anchor: 'func Store(r *web.Request)' },
            },
            {
                title: 'The policy',
                text: 'UpdateProject returns a function. It remembers the context and the project, and later receives the user.',
                question: 'Why return DenyAsNotFound for a stranger and Deny for a viewer?',
                answer: 'A stranger shouldn’t learn that the project exists. A viewer already knows, so the answer can be honest.',
                lessons: ['closures'],
                ref: { path: 'models/project.go', anchor: 'func UpdateProject(' },
            },
            {
                title: 'The model hook',
                text: 'The framework calls Creating before it inserts the row. It fills in defaults on the same task the handler holds.',
                question: 'Would this work with the receiver `(t Task)`?',
                answer: 'It would compile, but set the defaults on a copy. The inserted task wouldn’t have them.',
                lessons: ['methods', 'interfaces'],
                ref: { path: 'models/task.go', anchor: 'func (t *Task) Creating(' },
            },
            {
                title: 'The listener',
                text: 'A typed event arrives after the insert. The listener records activity, broadcasts, and queues a refresh of the statistics.',
                question: 'Two errors are dropped with `_`. Is that a bug?',
                answer: 'It is a choice: a missing activity line shouldn’t fail task creation. The cost is that nobody is told. Logging them would be safer.',
                lessons: ['errs', 'generics'],
                ref: { path: 'listeners/listeners.go', anchor: 'func recordTaskCreated(' },
            },
            {
                title: 'The test',
                text: 'The test drives real requests as an owner, a viewer and a stranger, then checks the database.',
                question: 'Which line would fail if the archived check were removed from the handler?',
                answer: 'The one that expects StatusLocked after posting to the archived project.',
                lessons: ['tabletests'],
                ref: {
                    path: 'tests/feature/projects_and_tasks_test.go',
                    anchor: '// Viewer can view members JSON',
                    lines: 46,
                },
            },
        ],
    },
    {
        id: 'csv-export',
        title: 'Exporting a CSV',
        summary: 'A queued chain of jobs, a streaming response, and a select that notices when the user leaves.',
        stops: [
            {
                title: 'Starting the chain',
                text: 'The handler records progress, then queues two jobs that run one after the other. It answers without waiting.',
                question: 'Why does Dispatch use `_, err =` and not `:=`?',
                answer: '`err` already exists in this scope and the first result isn’t needed, so there is no new variable to create.',
                lessons: ['variables', 'structs'],
                ref: { path: 'handlers/projectexports/projectexports.go', anchor: 'func Store(r *web.Request)' },
            },
            {
                title: 'Writing the rows',
                text: 'The loop ranges over an iterator. It loads tasks in groups of 500, and each turn may produce an error.',
                question: 'Why is `err` checked inside the loop?',
                answer: 'A later group can fail after earlier ones succeeded, so each item comes with its own error.',
                lessons: ['control', 'pointers', 'errs'],
                ref: { path: 'jobs/exports.go', anchor: 'func (j WriteExport) Handle(' },
            },
            {
                title: 'One export at a time',
                text: 'The middleware takes a lock, and defer gives it back whatever the job returns.',
                question: 'Why is the defer after the acquired check?',
                answer: 'Without the lock there is nothing of ours to release.',
                lessons: ['closures', 'cleanup', 'mutexes'],
                ref: { path: 'jobs/middleware.go', anchor: 'func withoutOverlapping(' },
            },
            {
                title: 'Streaming progress',
                text: 'The handler checks the cache every half second and sends changes to the browser. The select ends it when the request ends.',
                question: 'Name the ways this loop can end.',
                answer: 'The export is done or failed, the progress is gone, a read or send fails, the browser leaves, or 1,200 turns pass.',
                lessons: ['selects', 'channels', 'contexts'],
                ref: { path: 'handlers/projectexports/projectexports.go', anchor: 'return web.StreamEvents(' },
            },
            {
                title: 'When it fails',
                text: 'The Catch method records the failure, then tries to tell the user.',
                question: 'Why is the second error called findErr?',
                answer: '`err` is the job’s failure and is still needed for the message below.',
                lessons: ['errs', 'variables'],
                ref: { path: 'jobs/exports.go', anchor: 'func (c ExportFailed) Catch(' },
            },
            {
                title: 'The test',
                text: 'Jobs are plain structs, so the test can call Handle directly.',
                question: 'What does being able to call Handle directly tell you about the design?',
                answer: 'The work depends only on its fields and the context, not on a running queue.',
                lessons: ['tabletests', 'methods'],
                ref: { path: 'tests/feature/jobs_workflows_reports_test.go', anchor: 'func TestExportJobsGenerateCSV' },
            },
        ],
    },
    {
        id: 'review-workflow',
        title: 'Reviewing a task',
        summary: 'Steps that run together, a map used as a set, and a process that can wait for days.',
        stops: [
            {
                title: 'Avoiding an import circle',
                text: 'Workflows need actions, and actions need to start a workflow. A function variable breaks the circle.',
                question: 'What is the price of this solution?',
                answer: 'The variables are global and can be nil, so the code has to check them, and the compiler can’t prove they were set.',
                lessons: ['packages', 'functions'],
                ref: { path: 'actions/tasks.go', anchor: '// OnReviewEntered', lines: 5 },
            },
            {
                title: 'Detecting the change',
                text: 'The old and new status are compared. Read each condition aloud: what exactly starts a review?',
                question: 'Why compare `*oldAssignee != *task.AssigneeID` only after two nil checks?',
                answer: 'Reading through a nil pointer panics. `&&` and `||` stop early, so order protects the read.',
                lessons: ['pointers', 'control'],
                ref: { path: 'actions/tasks.go', anchor: 'func HandleTaskTransition(' },
            },
            {
                title: 'Two steps together',
                text: '`run.Go` starts both loads. Each Wait returns one typed result and one error.',
                question: 'How are these results passed without a shared variable?',
                answer: 'Each step returns its value, and Wait hands it to the workflow. Nothing is written by both.',
                lessons: ['goroutines', 'generics'],
                ref: { path: 'workflows/review_task.go', anchor: 'projectTask := run.Go(', lines: 37 },
            },
            {
                title: 'Counting approvals',
                text: 'A `map[int64]bool` remembers who approved, so a second click by the same person doesn’t count.',
                question: 'Why not just increase a counter?',
                answer: 'One reviewer approving twice would count as two people.',
                lessons: ['maps', 'control'],
                ref: { path: 'workflows/review_task.go', anchor: 'inbox := run.Inbox(decisionTok)', lines: 30 },
            },
            {
                title: 'The test',
                text: 'The owner approves twice and still counts once. The editor’s approval then completes the task.',
                question: 'What does this test prove that a unit test of one step couldn’t?',
                answer: 'That the steps work together: the run waits again after a repeated approval, and the task is only done after a second person.',
                lessons: ['tabletests'],
                ref: {
                    path: 'tests/feature/jobs_workflows_reports_test.go',
                    anchor: 'func TestReviewTaskWorkflowCollects',
                },
            },
        ],
    },
];

export const tourById = new Map(tours.map((tour) => [tour.id, tour]));
