package feature_test

import (
	"fmt"
	"net/http"
	"os"
	"testing"

	"go.laravel.com/feature"
	"go.laravel.com/model"

	"app/database/factories"
	"app/features"
	"app/models"
	"app/tests"
)

func TestPublicAndAuthInertiaPagesRender(t *testing.T) {
	client := tests.New(t)

	client.Get("/").AssertOK().AssertInertia("Welcome")
	client.Get("/about").AssertOK().AssertInertia("About")
	client.Get("/learn").AssertOK().AssertInertia("Learn/Index")
	client.Get("/learn/inertia").AssertOK().AssertInertia("Learn/Inertia")
	client.Get("/compare").AssertOK().AssertInertia("Compare/Index")
	client.Get("/language").AssertOK().AssertInertia("Language/Index")
	client.Get("/tours").AssertOK().AssertInertia("Tours/Index")
	client.Get("/language/unknown").AssertNotFound()
	client.Get("/login").AssertOK().AssertInertia("auth/Login")
	client.Get("/register").AssertOK().AssertInertia("auth/Register")
	client.Get("/forgot-password").AssertOK().AssertInertia("auth/ForgotPassword")

	unverified := client.Create(factories.User.State(factories.Unverified))
	client.ActingAs(&unverified).
		Get("/verify-email").
		AssertOK().
		AssertInertia("auth/VerifyEmail").
		AssertProp("email", unverified.Email)
}

func TestEveryGoExerciseHasALessonPage(t *testing.T) {
	client := tests.New(t)

	entries, err := os.ReadDir("../../learn")
	if err != nil {
		t.Fatal(err)
	}

	for _, entry := range entries {
		if !entry.IsDir() {
			continue
		}
		client.Get("/language/"+entry.Name()).
			AssertOK().
			AssertInertia("Language/Show").
			AssertProp("lesson", entry.Name())
	}
}

func TestAuthenticatedWorkspaceAndAdminInertiaPagesRender(t *testing.T) {
	client := tests.New(t)
	client.Seed("database")

	admin, err := model.Query[models.User]().WhereEq("email", "test@example.com").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	feature.Fake(client.Context(), features.KanbanBoard, true)
	feature.Fake(client.Context(), features.DashboardInsights, true)

	// Dashboard + deferred props
	dash := client.ActingAs(&admin).
		Get("/dashboard").
		AssertOK().
		AssertInertia("Dashboard").
		AssertDeferred("activity", "insights")
	dash.LoadDeferredProps().AssertProp("insights.busiest.0.slug", "website-relaunch")

	// Projects index, show (list & board), edit
	client.ActingAs(&admin).Get("/projects").AssertOK().AssertInertia("Projects/Index")

	proj := client.ActingAs(&admin).
		Get("/projects/website-relaunch").
		AssertOK().
		AssertInertia("Projects/Show").
		AssertProp("view", "list").
		AssertDeferred("stats")
	proj.LoadDeferredProps().AssertProp("stats.total", 44)

	client.ActingAs(&admin).
		Get("/projects/website-relaunch/board").
		AssertOK().
		AssertInertia("Projects/Show").
		AssertProp("view", "board")

	client.ActingAs(&admin).
		Get("/projects/website-relaunch/edit").
		AssertOK().
		AssertInertia("Projects/Edit")

	// Tasks index & show
	client.ActingAs(&admin).Get("/tasks").AssertOK().AssertInertia("Tasks/Index")

	task, err := model.Query[models.Task]().OrderBy("id").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}
	client.ActingAs(&admin).
		Get(fmt.Sprintf("/tasks/%d", task.ID)).
		AssertOK().
		AssertInertia("Tasks/Show").
		AssertProp("task.id", task.ID)

	// Notifications, Reports (+ deferred groups), Search, Profile, Admin
	client.ActingAs(&admin).Get("/notifications").AssertOK().AssertInertia("Notifications/Index")

	rep := client.ActingAs(&admin).
		Get("/reports").
		AssertOK().
		AssertInertia("Reports/Index").
		AssertDeferred("daily_throughput", "trend", "workload", "leaderboard", "needs_attention", "latest_activity")
	rep.LoadDeferredProps()

	client.ActingAs(&admin).Get("/search?q=relaunch").AssertOK().AssertInertia("Search/Index")
	client.ActingAs(&admin).Get("/profile").AssertOK().AssertInertia("Profile/Edit")
	client.ActingAs(&admin).Get("/admin/features").AssertOK().AssertInertia("Admin/Features")
	client.ActingAs(&admin).Get("/admin/users").AssertOK().AssertInertia("Admin/Users")

	// Custom 423 Locked Inertia error page on archived project mutation
	archived := client.Create(factories.Project.For("owner", admin).State(factories.Archived))
	client.ActingAs(&admin).
		Post("/projects/"+archived.Slug+"/tasks", nil).
		AssertStatus(http.StatusLocked).
		AssertInertia("Errors/ProjectArchived")
}
