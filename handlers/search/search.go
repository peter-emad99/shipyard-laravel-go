package search

import (
	"strings"

	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	searchpkg "go.laravel.com/search"
	"go.laravel.com/web"

	"app/models"
)

type Query struct {
	Q string `json:"q"`
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	q, err := r.Query[Query]()
	if err != nil {
		return web.Fail(err)
	}

	term := strings.TrimSpace(q.Q)
	head.Merge(r, head.Head{Title: "Search"})

	if term == "" {
		return inertia.Render("Search/Index", inertia.Props{
			"query":    "",
			"tasks":    []models.Task{},
			"projects": []models.Project{},
		})
	}

	var allowedProjectIDs []int64
	if !user.IsAdmin {
		rows, err := db.Select[struct {
			ProjectID int64 `db:"project_id"`
		}](r, "select project_id from project_user where user_id = ?", user.ID)
		if err != nil {
			return web.Fail(err)
		}
		for _, row := range rows {
			allowedProjectIDs = append(allowedProjectIDs, row.ProjectID)
		}
	}

	taskKeys, err := searchpkg.Query[models.Task](term).Limit(50).Keys(r)
	if err != nil {
		return web.Fail(err)
	}

	tasks := []models.Task{}
	if len(taskKeys) > 0 && (user.IsAdmin || len(allowedProjectIDs) > 0) {
		tq := model.Query[models.Task]().
			With("project", "assignee").
			WhereIn("id", taskKeys).
			OrderByDesc("id").
			Limit(20)
		if !user.IsAdmin {
			tq = tq.WhereIn("project_id", allowedProjectIDs)
		}
		tasks, err = tq.Get(r)
		if err != nil {
			return web.Fail(err)
		}
	}

	pq := model.Query[models.Project]().
		WithCount("tasks", "open_tasks").
		WhereLike("name", "%"+term+"%", false).
		OrderBy("name").
		Limit(10)
	if !user.IsAdmin {
		if len(allowedProjectIDs) == 0 {
			pq = pq.WhereEq("id", -1)
		} else {
			pq = pq.WhereIn("id", allowedProjectIDs)
		}
	}
	projects, err := pq.Get(r)
	if err != nil {
		return web.Fail(err)
	}

	return inertia.Render("Search/Index", inertia.Props{
		"query":    term,
		"tasks":    tasks,
		"projects": projects,
	})
}
