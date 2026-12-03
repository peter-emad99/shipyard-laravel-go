package support

import (
	"net/http"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

type ProjectArchivedError struct {
	Message string
}

func NewProjectArchivedError(message string) *ProjectArchivedError {
	if message == "" {
		message = "This project is archived and cannot be modified."
	}

	return &ProjectArchivedError{Message: message}
}

func (e *ProjectArchivedError) Error() string {
	return e.Message
}

func (e *ProjectArchivedError) StatusCode() int {
	return http.StatusLocked
}

func (e *ProjectArchivedError) Respond(r *web.Request) *web.Response {
	if r.ExpectsJSON() {
		return web.JSON(map[string]string{"message": e.Message}).WithStatus(http.StatusLocked)
	}

	head.ErrorPage(r, http.StatusLocked)

	return inertia.Render("Errors/ProjectArchived", inertia.Props{
		"message": e.Message,
	}).WithStatus(http.StatusLocked)
}
