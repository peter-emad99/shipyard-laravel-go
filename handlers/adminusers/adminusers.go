package adminusers

import (
	"strings"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/web"

	"app/models"
)

type Filters struct {
	Search string `json:"search"`
}

func Index(r *web.Request) *web.Response {
	filters, err := r.Query[Filters]()
	if err != nil {
		return web.Fail(err)
	}

	q := model.Query[models.User]().
		WithCount("projects", "assigned_tasks").
		OrderBy("name").
		OrderBy("id")

	if term := strings.TrimSpace(filters.Search); term != "" {
		q = q.WhereGroup(func(sub *model.Builder[models.User]) *model.Builder[models.User] {
			return sub.WhereLike("name", "%"+term+"%", false).
				OrWhereLike("email", "%"+term+"%", false)
		})
	}

	page, err := q.Paginate(r, r.Page(10))
	if err != nil {
		return web.Fail(err)
	}
	page = page.WithQueryString().OnEachSide(1)

	head.Merge(r, head.Head{Title: "Users"})

	return inertia.Render("Admin/Users", inertia.Props{
		"users":   page,
		"filters": filters,
	})
}
