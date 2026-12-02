package feature_test

import (
	"strings"
	"testing"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/crypt"
	"go.laravel.com/db"
	"go.laravel.com/httpclienttest"
	"go.laravel.com/laraveltest"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"
	"go.laravel.com/notificationtest"
	"go.laravel.com/workflowtest"

	"app/database/factories"
	"app/jobs"
	"app/mails"
	"app/models"
	"app/notifications"
	"app/reports"
	"app/tests"
	"app/workflows"
)

func TestDeliverWebhookSignsPayloadWithHMAC(t *testing.T) {
	client := tests.New(t)
	httpFake := httpclienttest.New(client)

	owner := client.Create(factories.User)
	hookURL := "https://hooks.example.com/shipyard"
	project := client.Create(factories.Project.For("owner", owner), func(p *models.Project) {
		p.WebhookURL = &hookURL
		p.WebhookSecret = new(crypt.NewEncrypted("super-secret-webhook-key"))
	})

	client.Attempt(jobs.DeliverWebhook{
		ProjectID: project.ID,
		Event:     "task.completed",
		Payload:   map[string]any{"task_id": 42},
	}).AssertSucceeded()

	httpFake.AssertSent(func(req *httpclienttest.Request) bool {
		return req.URL == hookURL &&
			req.Header.Get("X-Shipyard-Event") == "task.completed" &&
			strings.HasPrefix(req.Header.Get("X-Shipyard-Signature"), "sha256=") &&
			len(req.Header.Get("X-Shipyard-Signature")) == len("sha256=")+64
	})
}

func TestExportJobsGenerateCSVEmailAndUpdateProgress(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	sentMail := mailtest.New(client)
	sentNotif := notificationtest.New(client)

	owner := client.Create(factories.User)
	project := client.Create(factories.Project.For("owner", owner))
	client.Create(factories.Task.For("project", project).For("creator", owner), func(tk *models.Task) {
		tk.Title = "Export me"
	})

	client.Attempt(jobs.WriteExport{ProjectID: project.ID, UserID: owner.ID}).AssertSucceeded()
	client.Attempt(jobs.EmailExport{ProjectID: project.ID, UserID: owner.ID}).AssertSucceeded()

	progress, ok, err := cache.Get[jobs.ExportProgress](client.Context(), jobs.ExportProgressKey(project.ID, owner.ID))
	if err != nil || !ok || progress.State != "done" {
		t.Fatalf("expected export progress state=done, got ok=%v progress=%+v err=%v", ok, progress, err)
	}

	sentMail.AssertSent(func(m mails.ExportReady, e *mail.Email) bool {
		return m.RowCount == 1 && e.HasTo(owner.Email)
	})
	sentNotif.AssertSentTo(&owner, func(s notificationtest.Sent[notifications.InboxNotice]) bool {
		return strings.Contains(s.Notification.Title, "CSV export ready")
	})
}

func TestOnboardUserWorkflowSendsWelcomeThenTipsAfterTwoDays(t *testing.T) {
	client := tests.New(t)
	_ = workflowtest.New(client)
	sentMail := mailtest.New(client)

	user := client.Create(factories.User)

	run := workflowtest.Start(client, workflows.OnboardUser{UserID: user.ID})
	sentMail.AssertSent(func(m mails.Welcome, e *mail.Email) bool {
		return e.HasTo(user.Email)
	})
	run.AssertSleeping()

	client.Travel(49 * time.Hour)
	run.Advance()

	sentMail.AssertSent(func(m mails.GettingStartedTips, e *mail.Email) bool {
		return e.HasTo(user.Email)
	})
	run.AssertCompleted()
}

func TestReviewTaskWorkflowCollectsTwoApprovalsAndCompletesTask(t *testing.T) {
	client := tests.New(t)
	_ = workflowtest.New(client)
	sentNotif := notificationtest.New(client)

	owner := client.Create(factories.User)
	editor1 := client.Create(factories.User)
	editor2 := client.Create(factories.User)

	project := client.Create(factories.Project.For("owner", owner))
	if err := model.AttachWith(client.Context(), &project, "members", map[int64]db.Values{
		owner.ID:   {"role": string(models.RoleOwner)},
		editor1.ID: {"role": string(models.RoleEditor)},
		editor2.ID: {"role": string(models.RoleEditor)},
	}); err != nil {
		t.Fatal(err)
	}

	task := client.Create(factories.Task.For("project", project).For("creator", editor1), func(tk *models.Task) {
		tk.AssigneeID = &editor1.ID
		tk.Status = models.StatusReview
	})

	tok := workflows.ReviewDecisionToken(task.ID)
	run := workflowtest.Start(client, workflows.ReviewTask{TaskID: task.ID})
	run.AssertWaitingFor(tok)

	sentNotif.AssertSentTo(&owner, func(s notificationtest.Sent[notifications.ReviewRequestedNotice]) bool {
		return s.Notification.TaskTitle == task.Title
	})

	run.Resume(tok, workflows.ReviewDecision{Approved: true, ReviewerID: owner.ID}).
		AssertWaitingFor(tok)

	run.Resume(tok, workflows.ReviewDecision{Approved: true, ReviewerID: owner.ID}).
		AssertWaitingFor(tok)

	run.Resume(tok, workflows.ReviewDecision{Approved: true, ReviewerID: editor2.ID}).
		AssertCompleted()

	updated, err := model.Find[models.Task](client.Context(), task.ID)
	if err != nil {
		t.Fatal(err)
	}
	if !updated.IsDone() {
		t.Fatalf("expected task to be done after 2 approvals, got status=%s", updated.Status)
	}
}

func TestSQLReportsRunCleanlyAgainstSeededWorkspace(t *testing.T) {
	client := tests.New(t)
	client.Seed("database")

	user, err := model.Query[models.User]().WhereEq("email", "test@example.com").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.Attempt(jobs.SnapshotProjects{}).AssertSucceeded()

	throughput, err := reports.DailyThroughput(client.Context(), &user)
	if err != nil || len(throughput) != 14 {
		t.Fatalf("DailyThroughput failed: len=%d err=%v", len(throughput), err)
	}

	trend, err := reports.Trend(client.Context(), &user)
	if err != nil || len(trend) == 0 {
		t.Fatalf("Trend failed: len=%d err=%v", len(trend), err)
	}

	workload, err := reports.Workload(client.Context(), &user)
	if err != nil || len(workload) != 14 {
		t.Fatalf("Workload recursive CTE failed: len=%d err=%v", len(workload), err)
	}

	leaderboard, err := reports.Leaderboard(client.Context(), &user)
	if err != nil || len(leaderboard) == 0 {
		t.Fatalf("Leaderboard failed: len=%d err=%v", len(leaderboard), err)
	}

	attention, err := reports.NeedsAttention(client.Context(), &user)
	if err != nil || len(attention) == 0 {
		t.Fatalf("NeedsAttention failed: len=%d err=%v", len(attention), err)
	}

	activity, err := reports.LatestActivity(client.Context(), &user)
	if err != nil || len(activity) == 0 {
		t.Fatalf("LatestActivity failed: len=%d err=%v", len(activity), err)
	}
}

func TestAdminMailPreviewNotificationsAndLearnSource(t *testing.T) {
	client := tests.New(t)
	regular := client.Create(factories.User)
	admin := client.Create(factories.User.State(factories.Admin))

	client.ActingAs(&regular).PutJSON("/admin/features", map[string]any{
		"feature": "maintenance_banner",
		"scope":   "everyone",
		"enabled": true,
	}).AssertNotFound()

	client.ActingAs(&admin).
		From("/admin/features").
		WithoutRedirects().
		PutJSON("/admin/features", map[string]any{
			"feature": "maintenance_banner",
			"scope":   "everyone",
			"enabled": true,
		}).
		AssertRedirectBack()

	client.ActingAs(&admin).Get("/mail-preview/welcome").AssertOK().AssertSee("Welcome to Shipyard")
	client.ActingAs(&admin).Get("/mail-preview/due-soon").AssertOK().AssertSee("Tasks due tomorrow")

	client.Create(factories.InboxItem.For("user", regular))
	client.ActingAs(&regular).
		From("/notifications").
		WithoutRedirects().
		Post("/notifications/read", nil).
		AssertRedirectBack()

	unread, err := models.UnreadInboxCount(client.Context(), regular.ID)
	if err != nil || unread != 0 {
		t.Fatalf("expected 0 unread notifications, got %d (err=%v)", unread, err)
	}

	client.GetJSON("/learn/source?file=bootstrap/app.go&start=1&end=10").
		AssertOK().
		AssertJSONPath("file", "bootstrap/app.go")

	client.GetJSON("/learn/source?file=.env&start=1&end=5").AssertNotFound()
	client.GetJSON("/learn/source?file=../.env&start=1&end=5").AssertNotFound()
}
