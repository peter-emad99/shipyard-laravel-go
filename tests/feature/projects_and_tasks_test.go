package feature_test

import (
	"fmt"
	"net/http"
	"net/url"
	"testing"

	"go.laravel.com/db"
	"go.laravel.com/feature"
	"go.laravel.com/laraveltest"
	"go.laravel.com/model"
	"go.laravel.com/webtest"

	"app/database/factories"
	"app/features"
	"app/models"
	"app/tests"
)

func TestProjectsCRUDArchiveAndAuthorization(t *testing.T) {
	client := tests.New(t)
	owner := client.Create(factories.User)
	viewer := client.Create(factories.User)
	stranger := client.Create(factories.User)

	client.ActingAs(&owner).
		WithoutRedirects().
		Post("/projects", url.Values{
			"name":        {"Launchpad"},
			"description": {"Core product launch"},
			"color":       {"indigo"},
		}).
		AssertFound()

	project, err := model.Query[models.Project]().WhereEq("name", "Launchpad").First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	// Non-member receives 404 to hide existence.
	client.ActingAs(&stranger).
		Get("/projects/" + project.Slug + "/members").
		AssertNotFound()

	// Owner invites viewer.
	client.ActingAs(&owner).
		From("/projects/"+project.Slug).
		WithoutRedirects().
		Post("/projects/"+project.Slug+"/members", url.Values{
			"email": {viewer.Email},
			"role":  {"viewer"},
		}).
		AssertRedirectBack()

	// Viewer can view members JSON, but gets 403 trying to create a task.
	client.ActingAs(&viewer).
		GetJSON("/projects/" + project.Slug + "/members").
		AssertOK()

	client.ActingAs(&viewer).
		PostJSON("/projects/"+project.Slug+"/tasks", map[string]any{
			"title": "Blocked task",
		}).
		AssertForbidden()

	// Archive project -> editing returns 423 Locked.
	client.ActingAs(&owner).
		WithoutRedirects().
		Post("/projects/"+project.Slug+"/archive", nil).
		AssertRedirect("/projects/" + project.Slug)

	client.ActingAs(&owner).
		PostJSON("/projects/"+project.Slug+"/tasks", map[string]any{
			"title": "Blocked while archived",
		}).
		AssertStatus(http.StatusLocked)

	// Restore project -> creating tasks works again.
	client.ActingAs(&owner).
		WithoutRedirects().
		Delete("/projects/" + project.Slug + "/archive").
		AssertRedirect("/projects/" + project.Slug)

	client.ActingAs(&owner).
		From("/projects/"+project.Slug).
		WithoutRedirects().
		Post("/projects/"+project.Slug+"/tasks", url.Values{
			"title":    {"Ship v1"},
			"priority": {"high"},
		}).
		AssertRedirectBack()

	client.AssertDatabaseHas("tasks", db.Values{
		"project_id": project.ID,
		"title":      "Ship v1",
		"priority":   "high",
	})

	// Streamed JSON export returns tasks array.
	client.ActingAs(&owner).
		GetJSON("/projects/"+project.Slug+"/tasks").
		AssertOK().
		AssertJSONPath("tasks.0.title", "Ship v1")
}

func TestTasksChecklistDuplicateCommentsLikesAndAttachments(t *testing.T) {
	client := tests.New(t, laraveltest.FakeDisk("local"))
	owner := client.Create(factories.User)
	project := client.Create(factories.Project.For("owner", owner))
	if err := model.AttachWith(client.Context(), &project, "members", map[int64]db.Values{
		owner.ID: {"role": string(models.RoleOwner)},
	}); err != nil {
		t.Fatal(err)
	}

	task := client.Create(factories.Task.For("project", project).For("creator", owner), func(tk *models.Task) {
		tk.Title = "Original task"
		tk.Status = models.StatusTodo
	})

	// Partial PATCH updates only priority, leaving title untouched.
	client.ActingAs(&owner).
		From(fmt.Sprintf("/tasks/%d", task.ID)).
		WithoutRedirects().
		PatchJSON(fmt.Sprintf("/tasks/%d", task.ID), map[string]any{
			"priority": "urgent",
		}).
		AssertRedirectBack()

	reloaded, err := model.Find[models.Task](client.Context(), task.ID)
	if err != nil {
		t.Fatal(err)
	}
	if reloaded.Title != "Original task" || reloaded.Priority != models.PriorityUrgent {
		t.Fatalf("unexpected task after patch: %+v", reloaded)
	}

	// Checklist nested validation rejects blank item title.
	client.ActingAs(&owner).
		PutJSON(fmt.Sprintf("/tasks/%d/checklist", task.ID), map[string]any{
			"items": []map[string]any{{"title": "", "done": false}},
		}).
		AssertUnprocessable()

	// Valid checklist saves cleanly.
	client.ActingAs(&owner).
		From(fmt.Sprintf("/tasks/%d", task.ID)).
		WithoutRedirects().
		PutJSON(fmt.Sprintf("/tasks/%d/checklist", task.ID), map[string]any{
			"items": []map[string]any{
				{"title": "Step one", "done": true},
				{"title": "Step two", "done": false},
			},
		}).
		AssertRedirectBack()

	client.AssertDatabaseCount("checklist_items", 2)

	// Duplicate task copies checklist items unchecked.
	client.ActingAs(&owner).
		WithoutRedirects().
		Post(fmt.Sprintf("/tasks/%d/copies", task.ID), nil).
		AssertFound()

	client.AssertDatabaseCount("tasks", 2)
	client.AssertDatabaseCount("checklist_items", 4)

	// Post comment and idempotently like/unlike.
	client.ActingAs(&owner).
		From(fmt.Sprintf("/tasks/%d", task.ID)).
		WithoutRedirects().
		Post(fmt.Sprintf("/tasks/%d/comments", task.ID), url.Values{
			"body": {"Looks great!"},
		}).
		AssertRedirectBack()

	comment, err := model.Query[models.Comment]().WhereEq("task_id", task.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).From("/").WithoutRedirects().Post(fmt.Sprintf("/comments/%d/like", comment.ID), nil).AssertRedirectBack()
	client.ActingAs(&owner).From("/").WithoutRedirects().Post(fmt.Sprintf("/comments/%d/like", comment.ID), nil).AssertRedirectBack()

	liked, _ := model.Find[models.Comment](client.Context(), comment.ID)
	if liked.LikesCount != 1 {
		t.Fatalf("expected idempotent likes_count=1, got %d", liked.LikesCount)
	}

	client.ActingAs(&owner).From("/").WithoutRedirects().Delete(fmt.Sprintf("/comments/%d/like", comment.ID)).AssertRedirectBack()
	unliked, _ := model.Find[models.Comment](client.Context(), comment.ID)
	if unliked.LikesCount != 0 {
		t.Fatalf("expected likes_count=0 after unlike, got %d", unliked.LikesCount)
	}

	// Attachment upload: EICAR virus test string is rejected, clean .txt succeeds.
	client.ActingAs(&owner).
		From(fmt.Sprintf("/tasks/%d", task.ID)).
		WithoutRedirects().
		Upload(fmt.Sprintf("/tasks/%d/attachments", task.ID), nil, webtest.File{
			Field:   "file",
			Name:    "evil.txt",
			Content: []byte("X5O!EICAR-STANDARD-ANTIVIRUS-TEST-FILE!$H+H*"),
		}).
		AssertRedirectBack().
		AssertInvalidIn("attachment", "file")

	client.ActingAs(&owner).
		From(fmt.Sprintf("/tasks/%d", task.ID)).
		WithoutRedirects().
		Upload(fmt.Sprintf("/tasks/%d/attachments", task.ID), nil, webtest.File{
			Field:   "file",
			Name:    "notes.txt",
			Content: []byte("Shipyard release notes"),
		}).
		AssertRedirectBack()

	att, err := model.Query[models.Attachment]().WhereEq("task_id", task.ID).First(client.Context())
	if err != nil {
		t.Fatal(err)
	}

	client.ActingAs(&owner).
		Get(fmt.Sprintf("/attachments/%d", att.ID)).
		AssertOK().
		AssertSee("Shipyard release notes")

	// Feature-flagged Kanban board redirects when disabled.
	feature.Fake(client.Context(), features.KanbanBoard, false)
	client.ActingAs(&owner).
		From("/projects/" + project.Slug).
		WithoutRedirects().
		Get("/projects/" + project.Slug + "/board").
		AssertRedirectBack()
}
