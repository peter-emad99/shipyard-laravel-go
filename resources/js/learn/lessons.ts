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
            'SQL only returns days that had at least one completion, so `zeroFillThroughput` walks all 14 dates in Go, fills empty days with `0`, and recomputes the running total as it goes.',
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
            'Every night at 23:55, the scheduled `SnapshotProjects` job upserts one row per project per day into `project_snapshots` with `db.Table("project_snapshots").Upsert(ctx, values, uniqueBy, update)`.',
            '`reports.Trend` sums `open_tasks` and `done_tasks` across your active projects, grouped by day.',
            'Reading pre-aggregated snapshots costs about 30 rows per project, however many tasks exist.',
        ],
        sql: `select substr(day, 1, 10) as day,
       sum(open_tasks) as open_tasks,
       sum(done_tasks) as done_tasks
from project_snapshots
where project_id in ${MY_PROJECTS}
  and substr(day, 1, 10) >= ?
group by substr(day, 1, 10)
order by day asc`,
        why: 'Rebuilding past open/done counts from the live `tasks` table is slow and lossy: deleted and reopened tasks change history. Storing daily snapshots with an upsert (`INSERT … ON CONFLICT (project_id, day) DO UPDATE`) makes trends fast, and running the job twice is harmless.',
        tryIt: 'Run the snapshot job twice in a row. Because `project_id, day` is the unique key passed to `Upsert`, the second run updates today’s rows instead of adding duplicates.',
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
order by coalesce(l.activity_id, 0) desc, p.name asc limit 8`,
        why: 'This solves the classic “latest row per group” problem in one query instead of an N+1 loop across projects. It relies on ids only ever increasing, so `max(id)` is the newest row.',
        tryIt: 'Create a brand-new project with no tasks yet—because of `left join`, it still shows up with “No activity yet”.',
    },
    'dashboard.stats': {
        question: 'How many active projects do I have, and how many of my tasks are open, overdue, or done this week?',
        steps: [
            '`cache.Flexible(r, key, time.Minute, 10*time.Minute, …)` returns the cached `DashboardStats`. For the first minute it is fresh; after that the stale value is still served while a background refresh runs, until it is 10 minutes old.',
            'On a miss, `computeStats` runs four counts in parallel with `task.Run`. Each closure writes a different field of `stats`, so they never touch the same memory.',
            'The task counts are about you: tasks assigned to you that are open, overdue, or completed in the last 7 days.',
            'Creating, updating, archiving or deleting a project calls `actions.ForgetDashboardStats`. Task changes don’t, so task counts can lag by up to a minute.',
        ],
        sql: `select count(*) from projects where archived_at is null and exists (/* you are a member */);
select count(*) from tasks where assignee_id = ? and completed_at is null;
select count(*) from tasks where assignee_id = ? and completed_at is null and due_on is not null and due_on < ?;
select count(*) from tasks where assignee_id = ? and completed_at is not null and completed_at >= ?;`,
        why: 'Stale-while-revalidate keeps the dashboard instant on every visit: nobody waits for the refresh, and the numbers are never more than a few minutes old.',
        tryIt: 'Complete one of your tasks, then reload the dashboard: “done this week” may lag for up to a minute. Then archive a project and reload: the cache is forgotten and the counts update at once.',
    },
    'dashboard.insights': {
        question: 'How are tasks in my projects spread across the four statuses, and which projects are busiest?',
        steps: [
            'The handler checks `feature.For(user).Active(r, features.DashboardInsights)` before adding the deferred prop at all.',
            'A grouped query counts tasks per `status` across your active projects. Go then builds all four statuses (`todo`, `in_progress`, `review`, `done`) from a map, so a status with no tasks still shows as `0`.',
            'A model query ranks your three busiest projects with `.WithCount("open_tasks").OrderByCountDesc("open_tasks").Limit(3)`.',
        ],
        sql: `select status, count(*) as count from tasks where project_id in ${MY_PROJECTS} group by status;
select projects.*, (select count(*) from tasks where tasks.project_id = projects.id and completed_at is null) as open_tasks_count
from projects where id in ${MY_PROJECTS} order by open_tasks_count desc, name asc limit 3;`,
        why: '`inertia.Defer(…, "insights").Rescue()` lets the dashboard paint at once while the charts load in their own request, and a failing chart query doesn’t break the page.',
        tryIt: 'Turn `dashboard_insights` off for your user in `/admin/features` and reload `/dashboard`: the panel and its deferred request disappear.',
    },
    'projects.index': {
        question: 'Which projects can I see, who owns each one, and how many open and total tasks does each have?',
        steps: [
            '`r.Query[IndexFilters]()` reads `?search=` and `?archived=` into a typed struct.',
            '`archived` chooses `WhereNotNull("archived_at")` or `WhereNull("archived_at")`. Non-admins are limited with `WhereHas("members", …)` to projects they belong to.',
            '`.With("owner", "latest_task")` eager-loads relations in a second query, and `.WithCount("tasks", "open_tasks", "members")` adds the counts as subqueries, so there is no N+1.',
        ],
        sql: `select projects.*,
       (select count(*) from tasks where tasks.project_id = projects.id) as tasks_count,
       (select count(*) from tasks where tasks.project_id = projects.id and completed_at is null) as open_tasks_count,
       (select count(*) from project_user where project_user.project_id = projects.id) as members_count
from projects
where exists (select 1 from users join project_user on … where project_user.project_id = projects.id and users.id = ?)
  and archived_at is null
order by updated_at desc, id desc`,
        why: 'Laravel for Go has no lazy loading: a relationship is never fetched behind your back inside a loop. `.With(...)` and `.WithCount(...)` make every query visible in the code. (The SQL above is a sketch; the builder writes the exact text.)',
        tryIt: 'Switch between the Active and Archived tabs and watch the `archived` query parameter change which projects come back.',
    },
    'tasks.index': {
        question: 'How do filters, text search, sorting and pagination combine on the Tasks page?',
        steps: [
            '`r.Query[IndexFilters]()` decodes `?q=&status=&priority=&scope=` into a typed struct. `scope` defaults to `assigned` (or `created`, or everything you can see).',
            '`model.Query[models.Task]()` applies the project, scope, status and priority filters, eager-loads `project`, `assignee` and `creator`, and orders open tasks first (`completed_at`, then `due_on`, then newest).',
            'With a search term, the filtered query first plucks matching ids, then `search.Query[models.Task](term).WhereIn("id", ids)` ranks those by text. Either way the result is paginated 12 per page with `page.WithQueryString().OnEachSide(1)`.',
        ],
        sql: `select * from tasks
where project_id in ${MY_PROJECTS}
  and assignee_id = ? and status = ? and priority = ?
order by completed_at asc, due_on asc, id desc
limit 12 offset 0`,
        why: '`page.WithQueryString()` keeps the active filters on every pagination link, so page 2 still means “urgent tasks assigned to me”.',
        tryIt: 'Filter by Priority = Urgent and go to page 2: every pagination link carries `priority=urgent`.',
    },
};
