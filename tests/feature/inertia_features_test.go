package feature_test

import (
	"net/url"
	"strings"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/feature"

	"app/database/factories"
	"app/features"
	"app/models"
	"app/tests"
)

func TestFeatureFlagsComeBackOnEveryPartialReload(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	feature.Fake(client.Context(), features.KanbanBoard, true)

	client.ActingAs(&user).
		Get("/dashboard").
		ReloadOnly("pulse").
		AssertProp("features.kanban_board", true).
		AssertPropMissing("auth").
		AssertPropMissing("stats")
}

func TestProjectColorsAreSharedFromTheValidationList(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).Get("/dashboard").AssertProp("project_colors", models.AllowedProjectColors)
	client.Get("/login").AssertPropMissing("project_colors")
}

func TestTheRootViewUsesTheSignedInUsersTheme(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User, func(u *models.User) {
		u.Preferences = db.NewJSON(models.Preferences{Theme: "dark", Digest: true})
	})

	client.ActingAs(&user).Get("/dashboard").AssertOK().AssertSee(`data-theme="dark"`).AssertSee(`class="dark"`)
}

func TestCreatingAProjectFlashesAToastOnce(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)

	page := client.ActingAs(&owner).
		Post("/projects", url.Values{"name": {"Launchpad"}, "color": {"indigo"}}).
		AssertInertia("Projects/Show").
		AssertFlash("toast", "Project created.")

	page.Reload().AssertFlashMissing("toast")
}

func TestThePulseShowsServerTimeInTheViewersZone(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	utc := client.ActingAs(&user).Get("/dashboard").Prop[string]("pulse.server_time")
	if !strings.HasSuffix(utc, " UTC") {
		t.Errorf("without a time zone header the pulse should be in UTC, got %q", utc)
	}

	tokyo := client.ActingAs(&user).WithHeader("X-Timezone", "Asia/Tokyo").Get("/dashboard").Prop[string]("pulse.server_time")
	if !strings.HasSuffix(tokyo, " JST") {
		t.Errorf("with X-Timezone: Asia/Tokyo the pulse should be in JST, got %q", tokyo)
	}

	bogus := client.ActingAs(&user).WithHeader("X-Timezone", "Mars/Olympus").Get("/dashboard").Prop[string]("pulse.server_time")
	if !strings.HasSuffix(bogus, " UTC") {
		t.Errorf("an unknown zone should fall back to UTC, got %q", bogus)
	}
}

func TestReportsLoadEachDeferredGroupOnItsOwn(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).
		Get("/reports").
		AssertInertia("Reports/Index").
		AssertDeferredIn("charts", "daily_throughput", "trend", "workload").
		AssertDeferredIn("lists", "leaderboard", "needs_attention", "latest_activity").
		LoadDeferredGroups("charts").
		AssertPropMissing("leaderboard")
}
