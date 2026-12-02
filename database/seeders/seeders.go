package seeders

import (
	"context"
	"fmt"
	"time"

	laravel "go.laravel.com"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
)

var All = []laravel.Seeder{
	{Name: "database", Run: database, WithoutEvents: true},
}

func database(ctx context.Context) error {
	testUser, err := factories.User.State(factories.Admin).Create(ctx, func(u *models.User) {
		u.Name = "Test User"
		u.Email = "test@example.com"
	})
	if err != nil {
		return err
	}

	abigail, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "Abigail Otwell"
		u.Email = "abigail@example.com"
	})
	if err != nil {
		return err
	}

	james, err := factories.User.Create(ctx, func(u *models.User) {
		u.Name = "James Brooks"
		u.Email = "james@example.com"
	})
	if err != nil {
		return err
	}

	teammates, err := factories.User.CreateMany(ctx, 5)
	if err != nil {
		return err
	}

	today := date.Today(ctx)
	now := date.Now(ctx)

	// Project 1: Website relaunch
	websiteDesc := "Redesigning the marketing site, docs hub, and interactive onboarding flow for v2."
	website, err := createProjectWithMembers(ctx, models.Project{
		OwnerID:     testUser.ID,
		Name:        "Website relaunch",
		Slug:        "website-relaunch",
		Description: &websiteDesc,
		Color:       "rose",
	}, map[int64]models.MemberRole{
		testUser.ID: models.RoleOwner,
		abigail.ID:  models.RoleEditor,
		james.ID:    models.RoleViewer,
	}, teammates)
	if err != nil {
		return err
	}

	websiteNamed := []namedTask{
		{
			title:     "Finalize hero typography and color palette",
			body:      "Lock down the serif display pairing and confirm WCAG AA contrast across light and dark modes.",
			status:    models.StatusDone,
			priority:  models.PriorityHigh,
			assignee:  &abigail,
			dueOffset: -3,
			completed: true,
			comment:   "Contrast ratios passed AA across both themes.",
			checklist: []checkItem{
				{title: "Audit heading contrast in dark mode", done: true},
				{title: "Publish CSS custom properties", done: true},
			},
		},
		{
			title:     "Ship real-time project activity stream",
			body:      "Wire private Reverb channels and Inertia live props so task changes show up across open tabs.",
			status:    models.StatusInProgress,
			priority:  models.PriorityUrgent,
			assignee:  &testUser,
			dueOffset: 1,
			comment:   "Broadcast events and channel authorization are wired; polishing presence badges next.",
			checklist: []checkItem{
				{title: "Authorize private project channel", done: true},
				{title: "Push ProjectStatsRefreshed via BroadcastProps", done: true},
				{title: "Verify presence viewer avatars in two browsers", done: false},
			},
		},
		{
			title:     "Review API rate limit documentation",
			body:      "Confirm bearer token examples, curl snippets, and 429 retry-after headers match the Go API.",
			status:    models.StatusReview,
			priority:  models.PriorityMedium,
			assignee:  &abigail,
			dueOffset: 2,
			comment:   "Ready for review — updated the curl examples with shp_ token format.",
			checklist: []checkItem{
				{title: "Test /api/me with personal token", done: true},
				{title: "Verify 429 response body", done: false},
			},
		},
		{
			title:     "Build CSV and streamed JSON project exports",
			body:      "Run CSV generation in a queued chain with SSE progress updates and stream JSON directly from a cursor.",
			status:    models.StatusTodo,
			priority:  models.PriorityHigh,
			assignee:  &testUser,
			dueOffset: 4,
			comment:   "Will use web.StreamEvents for progress and web.JSONStream for instant JSON downloads.",
		},
		{
			title:     "Audit stale database indexes before launch",
			body:      "Inspect query plans on tasks(project_id, status) and tasks(assignee_id, due_on) with SQLite EXPLAIN.",
			status:    models.StatusInProgress,
			priority:  models.PriorityMedium,
			assignee:  &james,
			dueOffset: -2,
			comment:   "Overdue check: composite indexes are covering the main list filters.",
		},
		{
			title:     "Write interactive Go vs PHP comparison guide",
			body:      "Highlight idiomatic Laravel for Go patterns: typed validation, value-based models, and durable workflows.",
			status:    models.StatusTodo,
			priority:  models.PriorityLow,
			assignee:  &abigail,
			dueOffset: 7,
			comment:   "Outlined side-by-side snippets for routing, models, queues, and policies.",
		},
	}

	if err := seedNamedTasks(ctx, website, testUser, today, now, websiteNamed); err != nil {
		return err
	}

	allAssignees := append([]models.User{testUser, abigail, james}, teammates...)

	// 18 open factory tasks on Website relaunch
	openStatuses := []models.TaskStatus{models.StatusTodo, models.StatusInProgress, models.StatusReview}
	priorities := []models.Priority{models.PriorityLow, models.PriorityMedium, models.PriorityHigh, models.PriorityUrgent}
	for i := range 18 {
		assignee := allAssignees[i%len(allAssignees)]
		due := today.AddDays((i % 15) - 3)
		task := models.Task{
			ProjectID:  website.ID,
			CreatorID:  testUser.ID,
			AssigneeID: &assignee.ID,
			Title:      fmt.Sprintf("Launch checklist item #%d", i+1),
			Body:       "Generated demo task for testing filters, pagination, reports, and Kanban columns.",
			Status:     openStatuses[i%len(openStatuses)],
			Priority:   priorities[i%len(priorities)],
			DueOn:      &due,
		}
		if err := model.Create(ctx, &task); err != nil {
			return err
		}
	}

	// 20 done factory tasks completed across the past 14 days
	for i := range 20 {
		assignee := allAssignees[i%len(allAssignees)]
		daysAgo := i % 14
		completedAt := now.Add(-time.Duration(daysAgo*24+2) * time.Hour)
		due := today.AddDays(-daysAgo)
		task := models.Task{
			ProjectID:   website.ID,
			CreatorID:   testUser.ID,
			AssigneeID:  &assignee.ID,
			Title:       fmt.Sprintf("Completed milestone #%d", i+1),
			Body:        "Shipped work contributing to 14-day throughput and leaderboard metrics.",
			Status:      models.StatusDone,
			Priority:    priorities[i%len(priorities)],
			DueOn:       &due,
			CompletedAt: &completedAt,
		}
		if err := model.Create(ctx, &task); err != nil {
			return err
		}
	}

	// 14 days of project snapshots for Website relaunch
	for dayOffset := 13; dayOffset >= 0; dayOffset-- {
		day := today.AddDays(-dayOffset)
		openCount := int64(28 - (13-dayOffset)/2)
		doneCount := int64(8 + (13 - dayOffset))
		_, err := db.Table("project_snapshots").Upsert(ctx,
			[]db.Values{{
				"project_id": website.ID,
				"day":        day,
				"open_tasks": openCount,
				"done_tasks": doneCount,
			}},
			[]string{"project_id", "day"},
			[]string{"open_tasks", "done_tasks"},
		)
		if err != nil {
			return err
		}
	}

	// Project 2: Mobile app
	mobileDesc := "iOS and Android companion client sharing the bearer-token Shipyard API."
	mobile, err := createProjectWithMembers(ctx, models.Project{
		OwnerID:     abigail.ID,
		Name:        "Mobile app",
		Slug:        "mobile-app",
		Description: &mobileDesc,
		Color:       "emerald",
	}, map[int64]models.MemberRole{
		abigail.ID:  models.RoleOwner,
		testUser.ID: models.RoleEditor,
	}, nil)
	if err != nil {
		return err
	}

	mobileNamed := []namedTask{
		{
			title:     "Implement offline task queue sync",
			body:      "Persist pending completion toggles locally and replay them against POST /api/tasks/{task}/completion.",
			status:    models.StatusInProgress,
			priority:  models.PriorityHigh,
			assignee:  &testUser,
			dueOffset: 2,
			comment:   "Idempotent completion endpoint makes retries straightforward.",
		},
		{
			title:     "Add push notification deep links",
			body:      "Route incoming inbox notifications straight to the task screen.",
			status:    models.StatusTodo,
			priority:  models.PriorityMedium,
			assignee:  &abigail,
			dueOffset: 5,
			comment:   "Mapping /tasks/{id} URLs into native routes.",
		},
		{
			title:     "Design compact dark-mode task cards",
			body:      "Ensure priority pills and due dates remain readable on 375px viewports.",
			status:    models.StatusReview,
			priority:  models.PriorityMedium,
			assignee:  &testUser,
			dueOffset: 1,
			comment:   "Ready for Abigail's review.",
		},
		{
			title:     "Verify TestFlight signing certificates",
			body:      "Rotate expiring distribution profiles before beta cut.",
			status:    models.StatusDone,
			priority:  models.PriorityLow,
			assignee:  &abigail,
			dueOffset: -1,
			completed: true,
			comment:   "Certificates renewed and verified in CI.",
		},
	}

	if err := seedNamedTasks(ctx, mobile, abigail, today, now, mobileNamed); err != nil {
		return err
	}

	// Project 3: Infrastructure
	infraDesc := "Container builds, SQLite WAL backups, Reverb scaling, and observability."
	infra, err := createProjectWithMembers(ctx, models.Project{
		OwnerID:     testUser.ID,
		Name:        "Infrastructure",
		Slug:        "infrastructure",
		Description: &infraDesc,
		Color:       "sky",
	}, map[int64]models.MemberRole{
		testUser.ID: models.RoleOwner,
		james.ID:    models.RoleEditor,
	}, nil)
	if err != nil {
		return err
	}

	infraNamed := []namedTask{
		{
			title:     "Configure multi-stage Docker Compose stack",
			body:      "Run app, queue worker, scheduler, reverb, and Node SSR against a shared SQLite volume.",
			status:    models.StatusInProgress,
			priority:  models.PriorityHigh,
			assignee:  &james,
			dueOffset: 3,
			comment:   "Single static Go binary keeps the container image lean.",
		},
		{
			title:     "Verify nightly project snapshot schedule",
			body:      "Confirm SnapshotProjects runs at 23:55 with OnOneRunner lock.",
			status:    models.StatusTodo,
			priority:  models.PriorityMedium,
			assignee:  &testUser,
			dueOffset: 6,
			comment:   "Check commands/schedule.go and run tasks:overdue smoke test.",
		},
		{
			title:     "Set up webhook HMAC signature verification",
			body:      "Sign outbound task.completed payloads with SHA-256 and encrypted per-project secrets.",
			status:    models.StatusDone,
			priority:  models.PriorityUrgent,
			assignee:  &james,
			dueOffset: -2,
			completed: true,
			comment:   "Verified signature header format x-shipyard-signature: sha256=...",
		},
	}

	if err := seedNamedTasks(ctx, infra, testUser, today, now, infraNamed); err != nil {
		return err
	}

	// Seed a welcome inbox notification for Test User
	welcomeURL := "/projects/website-relaunch"
	inbox := models.InboxItem{
		UserID: testUser.ID,
		Title:  "Welcome to Shipyard for Go",
		Body:   "Explore Website relaunch, toggle Learning Mode in the sidebar, or open /learn to browse every Laravel for Go feature.",
		URL:    &welcomeURL,
	}
	return model.Create(ctx, &inbox)
}

type checkItem struct {
	title string
	done  bool
}

type namedTask struct {
	title     string
	body      string
	status    models.TaskStatus
	priority  models.Priority
	assignee  *models.User
	dueOffset int
	completed bool
	comment   string
	checklist []checkItem
}

func createProjectWithMembers(
	ctx context.Context,
	project models.Project,
	roles map[int64]models.MemberRole,
	extraEditors []models.User,
) (models.Project, error) {
	if err := model.Create(ctx, &project); err != nil {
		return project, err
	}

	attach := make(map[int64]db.Values, len(roles)+len(extraEditors))
	for userID, role := range roles {
		attach[userID] = db.Values{"role": string(role)}
	}
	for _, u := range extraEditors {
		if _, exists := attach[u.ID]; !exists {
			attach[u.ID] = db.Values{"role": string(models.RoleEditor)}
		}
	}

	if err := model.AttachWith(ctx, &project, "members", attach); err != nil {
		return project, err
	}

	ownerID := project.OwnerID
	if err := models.RecordProjectActivity(ctx, project.ID, &ownerID, fmt.Sprintf("created project %s", project.Name)); err != nil {
		return project, err
	}

	return project, nil
}

func seedNamedTasks(
	ctx context.Context,
	project models.Project,
	creator models.User,
	today date.Date,
	now time.Time,
	items []namedTask,
) error {
	for _, item := range items {
		due := today.AddDays(item.dueOffset)
		var assigneeID *int64
		if item.assignee != nil {
			assigneeID = &item.assignee.ID
		}
		var completedAt *time.Time
		if item.completed {
			t := now.Add(-24 * time.Hour)
			completedAt = &t
		}

		task := models.Task{
			ProjectID:   project.ID,
			CreatorID:   creator.ID,
			AssigneeID:  assigneeID,
			Title:       item.title,
			Body:        item.body,
			Status:      item.status,
			Priority:    item.priority,
			DueOn:       &due,
			CompletedAt: completedAt,
		}
		if err := model.Create(ctx, &task); err != nil {
			return err
		}

		if err := models.RecordTaskActivity(ctx, task.ID, &creator.ID, fmt.Sprintf("created task %q", task.Title)); err != nil {
			return err
		}

		for _, ci := range item.checklist {
			cItem := models.ChecklistItem{
				TaskID: task.ID,
				Title:  ci.title,
				Done:   ci.done,
			}
			if err := model.Create(ctx, &cItem); err != nil {
				return err
			}
		}

		if item.comment != "" && item.assignee != nil {
			comment := models.Comment{
				TaskID: task.ID,
				UserID: item.assignee.ID,
				Body:   item.comment,
			}
			if err := model.Create(ctx, &comment); err != nil {
				return err
			}
		}
	}

	return nil
}
