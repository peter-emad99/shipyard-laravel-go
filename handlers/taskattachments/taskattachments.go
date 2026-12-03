package taskattachments

import (
	"context"
	"errors"
	"fmt"
	"io"

	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
	"app/rules"
	"app/services"
	"app/support"
)

type StoreAttachmentForm struct {
	File *web.Upload `json:"file"`
}

func (f *StoreAttachmentForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.File, rule.Required, rule.Max(10240), rules.AttachmentFile{}),
	)
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	task, err := model.FromRoute[models.Task](r, "task")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	project, err := model.Find[models.Project](r, task.ProjectID)
	if err != nil {
		return web.Fail(err)
	}
	if project.IsArchived() {
		return web.Fail(support.NewProjectArchivedError("Unarchive this project before uploading attachments."))
	}

	form, err := r.ValidateIn[StoreAttachmentForm]("attachment")
	if err != nil {
		return web.Fail(err)
	}

	f, err := form.File.Open()
	if err != nil {
		return web.Fail(err)
	}
	data, err := io.ReadAll(f)
	_ = f.Close()
	if err != nil {
		return web.Fail(err)
	}

	if err := services.From(r).Scanner.Scan(r, form.File.Name, data); err != nil {
		if _, infected := errors.AsType[services.InfectedFileError](err); infected {
			return web.Invalid("file", err.Error())
		}
		return web.Fail(err)
	}

	storedPath, err := form.File.Store(r, storage.From(r), fmt.Sprintf("attachments/%d", task.ID))
	if err != nil {
		return web.Fail(err)
	}

	attachment := models.Attachment{
		TaskID: task.ID,
		UserID: user.ID,
		Name:   form.File.Name,
		Path:   storedPath,
		Size:   form.File.Size,
	}
	if err := model.Create(r, &attachment); err != nil {
		_ = storage.Delete(r, storedPath)
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Attachment uploaded.")
	return web.Back()
}

func Show(r *web.Request) *web.Response {
	attachment, err := model.FromRoute[models.Attachment](r, "attachment")
	if err != nil {
		return web.Fail(err)
	}

	task, err := model.Find[models.Task](r, attachment.TaskID)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	return web.DiskDownload(storage.From(r), attachment.Path, attachment.Name)
}

func Destroy(r *web.Request) *web.Response {
	attachment, err := model.FromRoute[models.Attachment](r, "attachment")
	if err != nil {
		return web.Fail(err)
	}

	task, err := model.Find[models.Task](r, attachment.TaskID)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.UpdateTask(r, &task)); err != nil {
		return web.Fail(err)
	}

	filePath := attachment.Path
	if err := model.Delete(r, &attachment); err != nil {
		return web.Fail(err)
	}

	r.Background(func(ctx context.Context) error {
		return storage.Delete(ctx, filePath)
	})

	inertia.Flash(r, "toast", "Attachment removed.")
	return web.Back()
}
