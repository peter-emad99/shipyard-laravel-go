export interface Lesson {
    question: string;
    steps: string[];
    sql: string;
    why: string;
    tryIt: string;
}

const MY_PROJECTS = '(/* your active project IDs */)';

export const lessons: Record<string, Lesson> = {
    'reports.leaderboard': {
        question: 'Who finished the most tasks in the last 30 days, and how much is still on their plate?',
        steps: [
            '`join tasks t on t.assignee_id = u.id` pairs every assigned task with its assignee. Unassigned tasks drop out.',
            '`group by u.id, u.name` folds all of one person’s tasks into a single row inside the `stats` CTE.',
            '`sum(case when … then 1 else 0 end)` computes two conditional counts in one table scan.',
            '`having completed > 0` filters out people who finished nothing in the window (you cannot filter an aggregate in `where`).',
            '`rank() over (order by completed desc, open asc)` assigns ties the same rank in the outer query.',
        ],
        sql: `with stats as (
    select u.id as user_id,
           u.name as name,
           sum(case when t.completed_at is not null and t.completed_at >= ? then 1 else 0 end) as completed,
           sum(case when t.completed_at is null then 1 else 0 end) as open
    from users u
    join tasks t on t.assignee_id = u.id
    where t.project_id in ${MY_PROJECTS}
    group by u.id, u.name
    having completed > 0
)
select user_id, name, completed, open,
       rank() over (order by completed desc, open asc) as position
from stats
order by position asc, name asc
limit 5`,
        why: 'One parameterized `db.Select[LeaderboardEntry]` returns both counts and the ranking straight into a typed Go slice, without loading every task row into memory. `db.In(ids)` safely expands the slice into placeholders.',
        tryIt: 'Change `AddDate(0, 0, -30)` in `reports.Leaderboard` to `-7`, or add a `urgent_open` conditional sum and show it in the table.',
    },
    'reports.throughput': {
        question: 'How many tasks were finished each day over the last two weeks, and what is the running total?',
        steps: [
            'The `daily` CTE groups completed tasks by calendar day (`substr(completed_at, 1, 10)`).',
            'The outer query runs a window function `sum(completed) over (order by day)` to compute a cumulative running total without collapsing rows.',
            'SQL only returns days that had at least one completion, so `zeroFillThroughput` walks all 14 dates in Go and fills empty days with `0`.',
        ],
        sql: `with daily as (
    select substr(completed_at, 1, 10) as day, count(*) as completed
    from tasks
    where project_id in ${MY_PROJECTS}
      and completed_at is not null
      and substr(completed_at, 1, 10) >= ?
    group by substr(completed_at, 1, 10)
)
select day, completed,
       sum(completed) over (order by day) as running_total
from daily
order by day asc`,
        why: 'The window function needs the daily counts to exist first. Splitting the aggregation into a CTE keeps the query readable, and filling calendar gaps in Go avoids dialect-specific date recursion when a simple loop is clearer.',
        tryIt: 'Compare with “Workload” below, which generates the missing calendar days inside SQL with a recursive CTE instead of Go.',
    },
    'reports.cte': {
        question: 'How many open tasks are due on each of the next 14 days, including days with none?',
        steps: [
            'A recursive CTE (`with recursive days(n, day) as (…)`) starts at `n = 0, date(?)` and keeps adding `+1 day` until `n < 13`, creating 14 calendar rows in SQL.',
            '`due_tasks` groups open tasks with a `due_on` date by calendar day.',
            '`from days left join due_tasks` guarantees every day appears in the output, and `coalesce(due_tasks.due, 0)` turns missing counts into `0`.',
        ],
        sql: `with recursive days(n, day) as (
    select 0, date(?)
    union all
    select n + 1, date(day, '+1 day') from days where n < 13
),
due_tasks as (
    select substr(due_on, 1, 10) as day, count(*) as due
    from tasks
    where project_id in ${MY_PROJECTS}
      and completed_at is null and due_on is not null
    group by substr(due_on, 1, 10)
)
select days.day as day, coalesce(due_tasks.due, 0) as due
from days
left join due_tasks on due_tasks.day = days.day
order by days.day asc`,
        why: '`go.laravel.com/db` keeps raw SQL first-class via `db.Select[T]` with `?` bindings and `db.In(ids)`, so complex SQLite/Postgres queries stay clean and strongly typed on the Go side.',
        tryIt: 'Change `left join` to `join` in `reports.Workload` and watch days with zero due tasks vanish from the bar chart.',
    },
    'reports.trend': {
        question: 'How has the backlog of open vs done tasks changed over the last 30 days?',
        steps: [
            'Each night, the scheduled `SnapshotProjects` job upserts one row per project per day into `project_snapshots` (`db.Upsert`).',
            '`reports.Trend` sums `open_tasks` and `done_tasks` across your active projects, grouped by day.',
            'Reading pre-aggregated daily snapshots is O(30 rows) regardless of how many thousands of tasks exist.',
        ],
        sql: `select substr(day, 1, 10) as day,
       sum(open_tasks) as open_tasks,
       sum(done_tasks) as done_tasks
from project_snapshots
where project_id in ${MY_PROJECTS}
  and substr(day, 1, 10) >= ?
group by substr(day, 1, 10)
order by day asc`,
        why: 'Reconstructing historical open/done counts from a live `tasks` table is impossible once statuses change. Storing daily snapshots with `INSERT ... ON CONFLICT DO UPDATE` makes historical trends fast and idempotent.',
        tryIt: 'Run the nightly snapshot job twice in a row—because of `OnConflict("project_id", "day")`, it updates today’s row cleanly with zero duplicates.',
    },
    'reports.attention': {
        question: 'Which open tasks are overdue, and which have sat in progress for a week with no updates?',
        steps: [
            "The first `select` finds open tasks whose `due_on` is before today and tags them with `'overdue' as reason`.",
            "`union all` appends a second `select` for `in_progress` tasks untouched for 7 days, tagged `'stale' as reason`.",
            '`and (t.due_on is null or substr(t.due_on, 1, 10) >= ?)` in the second branch prevents an overdue in-progress task from appearing twice.',
        ],
        sql: `select t.id as task_id, t.title, t.priority, p.name, p.slug, 'overdue' as reason, …
from tasks t join projects p on p.id = t.project_id
where t.project_id in ${MY_PROJECTS} and t.completed_at is null and substr(t.due_on, 1, 10) < ?
union all
select t.id as task_id, t.title, t.priority, p.name, p.slug, 'stale' as reason, …
from tasks t join projects p on p.id = t.project_id
where t.project_id in ${MY_PROJECTS} and t.completed_at is null and t.status = 'in_progress'
  and t.updated_at < ? and (t.due_on is null or substr(t.due_on, 1, 10) >= ?)
limit 8`,
        why: 'Two distinct business rules produce one uniform alert list in a single database round-trip. `union all` skips the extra deduplication pass because the branches are already mutually exclusive.',
        tryIt: 'Lower `staleCutoff` in `reports.NeedsAttention` from 7 days to 1 hour to see recently touched in-progress tasks appear as stale.',
    },
    'reports.activity': {
        question: 'What was the single most recent event in each project?',
        steps: [
            "An activity can belong directly to a project (`subject_type = 'project'`) or to a task inside it (`subject_type = 'task'`). The `project_events` CTE unions both into `(project_id, activity_id)`.",
            'The `latest` CTE groups by `project_id` and takes `max(activity_id)` to find the newest event per project.',
            'Left joins attach the activity text and actor name while still returning projects that have no activity yet.',
        ],
        sql: `with project_events as (
    select subject_id as project_id, id as activity_id from activities where subject_type = 'project' and subject_id in ${MY_PROJECTS}
    union all
    select t.project_id, a.id from activities a join tasks t on t.id = a.subject_id where a.subject_type = 'task' and t.project_id in ${MY_PROJECTS}
),
latest as (select project_id, max(activity_id) as activity_id from project_events group by project_id)
select p.id, p.name, p.slug, p.color, a.description, u.name as actor_name, a.created_at as happened_at
from projects p
left join latest l on l.project_id = p.id
left join activities a on a.id = l.activity_id
left join users u on u.id = a.user_id
where p.id in ${MY_PROJECTS}
order by l.activity_id desc limit 8`,
        why: 'This solves the classic “latest row per group” problem in one query instead of an N+1 loop across projects. Auto-incrementing IDs let `max(id)` identify the newest row reliably.',
        tryIt: 'Create a brand-new project with no tasks yet—because of `left join`, it still shows up with “No activity yet”.',
    },
    'dashboard.stats': {
        question: 'How many active projects, open tasks, due-today tasks, and overdue tasks do I have?',
        steps: [
            '`cache.Flexible` serves a cached `DashboardStats` value for 2 minutes (and refreshes stale values in the background for up to 10 minutes).',
            'On a cache miss, `computeStats` loads your active project IDs and counts open, due-today, overdue, and completed-this-week tasks scoped to those projects.',
            'Whenever a task or project changes, listeners call `actions.ForgetDashboardStats` so the next visit stays fresh.',
        ],
        sql: `select count(*) from tasks where project_id in ${MY_PROJECTS} and completed_at is null;
select count(*) from tasks where project_id in ${MY_PROJECTS} and completed_at is null and due_on = ?;
select count(*) from tasks where project_id in ${MY_PROJECTS} and completed_at is null and due_on < ?;`,
        why: 'Stale-while-revalidate caching (`cache.Flexible`) keeps the dashboard instant on every navigation while guaranteeing counts never drift for long.',
        tryIt: 'Open two tabs, complete a task in one, and refresh the dashboard—the listener invalidates the cache key automatically.',
    },
    'dashboard.insights': {
        question: 'How are my workspace tasks distributed across the four workflow statuses and top projects?',
        steps: [
            'The handler checks `features.DashboardInsights.ActiveFor(r, user)` before even registering the deferred prop.',
            'A grouped query counts tasks per `status` across active projects, then Go pads all four statuses (`todo`, `in_progress`, `in_review`, `done`) so every bar renders even at `0`.',
            'A second query ranks the top 5 projects by open task count using `group by` and `limit 5`.',
        ],
        sql: `select status, count(*) as total from tasks where project_id in ${MY_PROJECTS} group by status;
select p.name, p.slug, count(t.id) as open_count
from projects p left join tasks t on t.project_id = p.id and t.completed_at is null
where p.id in ${MY_PROJECTS} group by p.id order by open_count desc limit 5;`,
        why: 'Putting `insights` inside `inertia.Defer(..., "insights")` lets the dashboard paint immediately while the chart queries resolve in a parallel background request.',
        tryIt: 'Toggle `dashboard_insights` off for your user in `/admin/features` and reload `/dashboard`—the entire panel and its deferred request disappear.',
    },
    'projects.index': {
        question: 'Which projects can I see, who owns each one, and how many open/total tasks does it have?',
        steps: [
            'Active vs archived filtering uses reusable query scopes (`models.ActiveProjects` / `models.ArchivedProjects`).',
            'Non-admins are filtered to projects where they appear in the `project_user` join table.',
            '`.With("owner")`, `.WithCount("tasks")`, and `.WithCount("open_tasks")` eager-load the owner and compute counts in SQL with zero N+1 queries.',
        ],
        sql: `select projects.*,
       (select count(*) from tasks where tasks.project_id = projects.id) as tasks_count,
       (select count(*) from tasks where tasks.project_id = projects.id and completed_at is null) as open_tasks_count
from projects
where archived_at is null and id in (select project_id from project_user where user_id = ?)
order by id desc`,
        why: 'Laravel for Go has no lazy loading on models—relationships are never silently fetched inside a loop. Declaring `.With(...)` and `.WithCount(...)` makes every query explicit.',
        tryIt: 'Switch between Active and Archived tabs and watch the `archived=1` query parameter trigger a partial reload of just the `projects` prop.',
    },
    'tasks.index': {
        question: 'How do filters, full-text search, sorting, and pagination compose on the Tasks page?',
        steps: [
            '`r.Query[IndexFilters]()` decodes `?q=&status=&priority=&project=&assigned=&page=` into a typed Go struct.',
            'When `q` is non-empty, `search.Query[models.Task](filters.Q)` searches the task index and chains `.WhereIn("project_id", ids)` + `.With("project", "assignee")` + `.Paginate(r, 15)`.',
            'Otherwise `model.Query[models.Task]()` applies each optional filter, orders incomplete tasks before completed ones (`completed_at`, `due_on`, `id desc`), and returns `page.WithQueryString().OnEachSide(1)`.',
        ],
        sql: `select * from tasks
where project_id in ${MY_PROJECTS}
  and status = ? and priority = ?
order by (completed_at is not null) asc, (due_on is null) asc, due_on asc, id desc
limit 15 offset 0`,
        why: 'Chaining `page.WithQueryString()` preserves active filters on every pagination link, while `useRemember` on the frontend keeps your table/filters snappy across visits.',
        tryIt: 'Filter by Priority = Urgent and navigate to page 2—every pagination link carries `priority=urgent` automatically.',
    },
};
