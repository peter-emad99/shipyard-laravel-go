/**
 * Real code from this app with clickable pieces. Each mark is written `[[code‖what it means]]`.
 * `npm run check:learning` removes the marks and checks the code still appears in `path`
 * (tabs read as four spaces), so the snippets can't drift from the source.
 */
export interface DecodedSnippet {
    id: string;
    title: string;
    summary: string;
    path: string;
    code: string;
    lessons: string[];
}

export interface Segment {
    text: string;
    note?: string;
}

export function segments(code: string): Segment[] {
    const parts: Segment[] = [];
    const pattern = /\[\[(.+?)‖(.+?)\]\]/gs;
    let last = 0;
    for (const match of code.matchAll(pattern)) {
        if (match.index > last) parts.push({ text: code.slice(last, match.index) });
        parts.push({ text: match[1], note: match[2] });
        last = match.index + match[0].length;
    }
    if (last < code.length) parts.push({ text: code.slice(last) });
    return parts;
}

export const decodedSnippets: DecodedSnippet[] = [
    {
        id: 'handler',
        title: 'A handler',
        summary: 'Load a project from the URL, check access, and fail early.',
        path: 'handlers/projects/projects.go',
        code: `[[func RenderView(r *web.Request, view string) *web.Response {‖A plain function, not a method. It takes the request and returns a response; nothing else is injected.]]
    [[user := models.CurrentUser(r)‖:= declares user. CurrentUser reads the signed-in user from the request, which is also a context.Context.]]
    [[project, err := model.FromRoute[models.Project](r, "project")‖A generic call: [models.Project] says which model to load. It returns the value and an error, in that order.]]
    [[if err != nil {
        return web.Fail(err)
    }‖The error path comes first and returns early. web.Fail turns the error into a 404, 403 or 500 response.]]

    [[if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {‖An if with an init statement: this err exists only inside the if. &project passes the address, so the policy reads the same project, not a copy.]]
        return web.Fail(err)
    }`,
        lessons: ['functions', 'errs', 'generics', 'pointers'],
    },
    {
        id: 'policy',
        title: 'A policy',
        summary: 'Authorization as a function that returns a function.',
        path: 'models/project.go',
        code: `[[func ViewProject(ctx context.Context, project *Project) auth.Ability[User] {‖Takes a context and a pointer to the project. Returns an auth.Ability[User], which is a function type.]]
    [[return func(user *User) error {‖A closure: this anonymous function remembers ctx and project, and runs later when Authorize calls it with the user.]]
        [[if user.IsAdmin {
            return nil
        }‖nil means “no error”: allowed.]]

        [[ok, err := project.HasMember(ctx, user.ID)‖A method that queries the database, so it takes ctx and can fail.]]
        if err != nil {
            return err
        }
        [[if !ok {
            return auth.DenyAsNotFound()
        }‖Deny with a 404 instead of a 403, so strangers can’t tell the project exists.]]

        return nil`,
        lessons: ['closures', 'pointers', 'errs', 'contexts'],
    },
    {
        id: 'form',
        title: 'A form with rules',
        summary: 'A typed request body for a partial update.',
        path: 'handlers/tasks/tasks.go',
        code: `[[type UpdateTaskForm struct {‖A struct type. r.Validate[UpdateTaskForm]() decodes the JSON body into it and runs its rules.]]
    [[Title      validation.Sometimes[string]     \`json:"title"\`‖A generic type: Sometimes[string] remembers whether the field was sent at all, so a PATCH can leave it unchanged. The backtick string is a tag naming the JSON key.]]
    Body       validation.Sometimes[*string]    \`json:"body"\`
    Status     validation.Sometimes[string]     \`json:"status"\`
    Priority   validation.Sometimes[string]     \`json:"priority"\`
    [[AssigneeID validation.Sometimes[*int64]     \`json:"assignee_id"\`‖*int64 can be nil, so the client can send null to unassign.]]
    DueOn      validation.Sometimes[*date.Date] \`json:"due_on"\`
}

[[func (f *UpdateTaskForm) Rules() validation.Rules {‖A method with a pointer receiver. Having a Rules method is what makes the form validatable: an interface, satisfied without saying so.]]
    return validation.For(f,
        [[rule.Field(&f.Title, rule.Required, rule.Max(160)),‖&f.Title is the address of the field, so the rule knows which field it checks and can name it in the error.]]`,
        lessons: ['structs', 'generics', 'methods', 'interfaces'],
    },
    {
        id: 'iterator',
        title: 'A streaming query',
        summary: 'Reading thousands of rows without loading them all.',
        path: 'jobs/exports.go',
        code: `[[for task, err := range model.Query[models.Task]().‖range over an iterator: LazyByID returns an iter.Seq2[models.Task, error], and this loop body runs once per task.]]
        WhereEq("project_id", j.ProjectID).
        [[With("assignee").‖Eager-loads each task’s assignee, like Laravel’s with().]]
        OrderBy("id").
        [[LazyByID(ctx, 500) {‖Fetches 500 rows per query, then hands them out one at a time. Breaking out of the loop stops the fetching.]]
        [[if err != nil {
            return err
        }‖Each step can fail, so the error is checked inside the loop.]]`,
        lessons: ['iterators', 'errs'],
    },
    {
        id: 'bootstrap',
        title: 'Startup wiring',
        summary: 'How two packages that need each other avoid an import cycle.',
        path: 'bootstrap/app.go',
        code: `[[func init() {‖Runs once at startup, before main, after the package’s variables are set.]]
    [[actions.OnReviewEntered = workflows.StartTaskReview‖actions declares a function variable; bootstrap fills it with a workflow function. actions never imports workflows, so there is no cycle.]]
    actions.OnReviewLeft = workflows.CancelTaskReview
}`,
        lessons: ['running', 'design', 'closures'],
    },
    {
        id: 'test',
        title: 'A feature test',
        summary: 'An HTTP test with users from factories.',
        path: 'tests/feature/projects_and_tasks_test.go',
        code: `[[func TestProjectsCRUDArchiveAndAuthorization(t *testing.T) {‖A test is a function named TestXxx taking *testing.T, in a _test.go file. go test finds and runs it.]]
    [[client := tests.New(t)‖Builds the app with a fresh test database and returns an HTTP client for it.]]
    [[owner := client.Create(factories.User)‖Inserts a user from a factory and returns it.]]
    viewer := client.Create(factories.User)
    stranger := client.Create(factories.User)

    [[client.ActingAs(&owner).‖Method chaining: each call returns the client. &owner passes a pointer to the user.]]
        WithoutRedirects().
        [[Post("/projects", url.Values{
            "name":        {"Launchpad"},
            "description": {"Core product launch"},
            "color":       {"indigo"},
        }).‖url.Values is a map[string][]string; the inner braces are slice literals with the element type left out.]]
        [[AssertFound()‖Expects a 302 redirect. A failed assertion marks the test as failed.]]`,
        lessons: ['tabletests', 'maps', 'pointers'],
    },
];
