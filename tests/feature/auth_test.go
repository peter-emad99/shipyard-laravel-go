package feature_test

import (
	"fmt"
	"net/url"
	"testing"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/mailtest"
	"go.laravel.com/model"

	"app/database/factories"
	"app/models"
	"app/support"
	"app/tests"
)

func TestUsersCanRegisterVerifyAndLogin(t *testing.T) {
	client := tests.New(t)
	emails := mailtest.New(client)

	client.WithoutRedirects().Post("/register", url.Values{
		"name":                  {"Ada Lovelace"},
		"email":                 {"ada@example.com"},
		"password":              {"secret123"},
		"password_confirmation": {"secret123"},
		"terms":                 {"on"},
	}).AssertRedirect("/dashboard")

	client.AssertDatabaseHas("users", db.Values{
		"email": "ada@example.com",
		"name":  "Ada Lovelace",
	})

	emails.AssertQueued(func(_ auth.VerificationEmail, m mail.QueuedEmail) bool {
		return m.HasTo("ada@example.com")
	})

	client.WithoutRedirects().Post("/logout", nil).AssertRedirect("/")

	client.From("/login").WithoutRedirects().Post("/login", url.Values{
		"email":    {"ada@example.com"},
		"password": {"wrong-pass"},
	}).AssertRedirectBackWithErrors("email")

	client.WithoutRedirects().Post("/login", url.Values{
		"email":    {"ada@example.com"},
		"password": {"secret123"},
	}).AssertRedirect("/dashboard")
}

func TestUsersCanManagePreferencesAndAPIToken(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)

	client.ActingAs(&user).
		From("/profile").
		WithoutRedirects().
		Patch("/preferences", url.Values{
			"theme":         {"dark"},
			"learning_mode": {"false"},
		}).
		AssertRedirectBack()

	updated, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if updated.Preferences.V.Theme != "dark" || updated.Preferences.V.LearningMode {
		t.Fatalf("unexpected preferences: %+v", updated.Preferences.V)
	}

	client.ActingAs(&user).
		From("/profile").
		WithoutRedirects().
		Post("/api-token", nil).
		AssertRedirectBack()

	reloaded, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if reloaded.APIToken == nil || len(*reloaded.APIToken) != 64 {
		t.Fatalf("expected 64-char sha256 api token hash, got %v", reloaded.APIToken)
	}

	client.ActingAs(&user).
		From("/profile").
		WithoutRedirects().
		Delete("/api-token").
		AssertRedirectBack()

	cleared, err := model.Find[models.User](client.Context(), user.ID)
	if err != nil {
		t.Fatal(err)
	}
	if cleared.APIToken != nil {
		t.Fatalf("expected api token to be cleared, got %v", *cleared.APIToken)
	}
}

func TestBearerTokenAPIAllowsAssignedTasksAndCompletion(t *testing.T) {
	client := tests.New(t)
	user := client.Create(factories.User)
	project := client.Create(factories.Project.For("owner", user))
	if err := model.AttachWith(client.Context(), &project, "members", map[int64]db.Values{
		user.ID: {"role": string(models.RoleOwner)},
	}); err != nil {
		t.Fatal(err)
	}

	task := client.Create(factories.Task.For("project", project).For("creator", user), func(tk *models.Task) {
		tk.AssigneeID = &user.ID
		tk.Status = models.StatusTodo
	})

	plain, err := support.IssueAPIToken(client.Context(), &user)
	if err != nil {
		t.Fatal(err)
	}

	client.GetJSON("/api/me").AssertUnauthorized()

	client.WithToken(plain).
		GetJSON("/api/me").
		AssertOK().
		AssertJSONPath("email", user.Email)

	client.WithToken(plain).
		GetJSON("/api/tasks").
		AssertOK().
		AssertJSONPath("data.0.id", task.ID)

	client.WithToken(plain).
		PostJSON(fmt.Sprintf("/api/tasks/%d/completion", task.ID), nil).
		AssertCreated().
		AssertJSONPath("id", task.ID)

	done, err := model.Find[models.Task](client.Context(), task.ID)
	if err != nil {
		t.Fatal(err)
	}
	if !done.IsDone() {
		t.Fatal("expected task to be marked done")
	}
}
