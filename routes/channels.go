package routes

import (
	"strconv"

	"go.laravel.com/broadcast"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/models"
)

func Channels(channel *routing.Channels) {
	channel.Private("projects.{project}", authorizeProject)
	channel.Private("tasks.{task}", authorizeTask)
	channel.Presence("projects.{project}.viewers", authorizeProjectViewers)
	channel.Private("users.{user}", authorizeUser)
}

func authorizeProject(r *web.Request) (bool, error) {
	user := models.CurrentUser(r)
	if user == nil {
		return false, nil
	}
	if user.IsAdmin {
		return true, nil
	}

	project, err := findProjectByIDOrSlug(r, r.PathValue("project"))
	if err != nil {
		if db.IsNotFound(err) {
			return false, nil
		}
		return false, err
	}

	return project.HasMember(r, user.ID)
}

func authorizeTask(r *web.Request) (bool, error) {
	user := models.CurrentUser(r)
	if user == nil {
		return false, nil
	}
	if user.IsAdmin {
		return true, nil
	}

	taskID, err := strconv.ParseInt(r.PathValue("task"), 10, 64)
	if err != nil {
		return false, nil
	}

	task, err := model.Find[models.Task](r, taskID)
	if err != nil {
		if db.IsNotFound(err) {
			return false, nil
		}
		return false, err
	}

	project, err := model.Find[models.Project](r, task.ProjectID)
	if err != nil {
		return false, err
	}

	return project.HasMember(r, user.ID)
}

func authorizeProjectViewers(r *web.Request) (*broadcast.Member, error) {
	user := models.CurrentUser(r)
	if user == nil {
		return nil, nil
	}

	project, err := findProjectByIDOrSlug(r, r.PathValue("project"))
	if err != nil {
		if db.IsNotFound(err) {
			return nil, nil
		}
		return nil, err
	}

	if !user.IsAdmin {
		ok, err := project.HasMember(r, user.ID)
		if err != nil || !ok {
			return nil, err
		}
	}

	return &broadcast.Member{
		ID:   strconv.FormatInt(user.ID, 10),
		Info: user.Summary(),
	}, nil
}

func authorizeUser(r *web.Request) (bool, error) {
	user := models.CurrentUser(r)
	if user == nil {
		return false, nil
	}

	return strconv.FormatInt(user.ID, 10) == r.PathValue("user"), nil
}

func findProjectByIDOrSlug(r *web.Request, raw string) (models.Project, error) {
	if id, err := strconv.ParseInt(raw, 10, 64); err == nil {
		return model.Find[models.Project](r, id)
	}

	return model.Query[models.Project]().WhereEq("slug", raw).First(r)
}
