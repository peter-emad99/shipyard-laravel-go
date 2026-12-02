package support

import (
	"go.laravel.com/web"

	"app/models"
)

type RecentProject struct {
	Name  string `json:"name"`
	Slug  string `json:"slug"`
	Color string `json:"color"`
}

func RecentProjects(r *web.Request) []RecentProject {
	items, ok := r.Session().Value[[]RecentProject]("recent_projects")
	if !ok {
		return []RecentProject{}
	}

	return items
}

func RememberRecentProject(r *web.Request, project *models.Project) {
	current := RecentProjects(r)
	next := make([]RecentProject, 0, 4)
	next = append(next, RecentProject{
		Name:  project.Name,
		Slug:  project.Slug,
		Color: project.Color,
	})

	for _, item := range current {
		if item.Slug == project.Slug {
			continue
		}
		if len(next) >= 4 {
			break
		}
		next = append(next, item)
	}

	r.Session().Put("recent_projects", next)
}
