package projectboard

import (
	"go.laravel.com/web"

	"app/handlers/projects"
)

func Show(r *web.Request) *web.Response {
	return projects.RenderView(r, "board")
}
