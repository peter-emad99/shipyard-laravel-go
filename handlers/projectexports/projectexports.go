package projectexports

import (
	"encoding/json"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/cache"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/queue"
	"go.laravel.com/web"

	"app/jobs"
	"app/models"
)

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	if err := jobs.SetExportProgress(r, project.ID, user.ID, jobs.ExportProgress{
		State:   "writing",
		Percent: 0,
	}); err != nil {
		return web.Fail(err)
	}

	_, err = queue.NewChain(
		jobs.WriteExport{ProjectID: project.ID, UserID: user.ID},
		jobs.EmailExport{ProjectID: project.ID, UserID: user.ID},
	).
		OnQueue("exports").
		Catch(jobs.ExportFailed{ProjectID: project.ID, UserID: user.ID}).
		Dispatch(r)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "CSV export queued. Watch live progress or check your email shortly.")
	return web.Back()
}

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	key := jobs.ExportProgressKey(project.ID, user.ID)

	return web.StreamEvents(func(send func(web.Event) error) error {
		var last string
		ticker := time.NewTicker(500 * time.Millisecond)
		defer ticker.Stop()

		for range 1200 {
			progress, ok, err := cache.Get[jobs.ExportProgress](r, key)
			if err != nil {
				return err
			}
			if !ok {
				return nil
			}

			raw, err := json.Marshal(progress)
			if err != nil {
				return err
			}
			payload := string(raw)
			if payload != last {
				last = payload
				if err := send(web.Event{Name: "progress", Data: payload}); err != nil {
					return err
				}
			}
			if progress.State == "done" || progress.State == "failed" {
				return nil
			}

			select {
			case <-r.Done():
				return nil
			case <-ticker.C:
			}
		}

		return nil
	})
}
