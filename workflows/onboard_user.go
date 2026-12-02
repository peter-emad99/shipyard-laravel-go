package workflows

import (
	"context"
	"time"

	"go.laravel.com/db"
	"go.laravel.com/mail"
	"go.laravel.com/model"
	"go.laravel.com/urls"
	"go.laravel.com/workflow"

	"app/mails"
	"app/models"
)

type OnboardUser struct {
	UserID int64 `json:"user_id"`
}

func (OnboardUser) WorkflowName() string {
	return "users.onboard"
}

func (w OnboardUser) Handle(run *workflow.Run) error {
	if err := run.Do("send welcome email", func(ctx context.Context) error {
		user, err := model.Find[models.User](ctx, w.UserID)
		if err != nil {
			if db.IsNotFound(err) {
				return nil
			}
			return err
		}

		return mail.To(user.MailAddress()).Send(ctx, mails.Welcome{
			UserName:     user.Name,
			DashboardURL: urls.To(ctx, "/dashboard"),
		})
	}); err != nil {
		return err
	}

	if err := run.Sleep(48*time.Hour, workflow.Named("let them explore")); err != nil {
		return err
	}

	created, err := run.Step("count created tasks", func(ctx context.Context) (int, error) {
		return model.Query[models.Task]().WhereEq("creator_id", w.UserID).Count(ctx)
	})
	if err != nil {
		return err
	}

	if created == 0 {
		return run.Do("send tips", func(ctx context.Context) error {
			user, err := model.Find[models.User](ctx, w.UserID)
			if err != nil {
				if db.IsNotFound(err) {
					return nil
				}
				return err
			}

			return mail.To(user.MailAddress()).Send(ctx, mails.GettingStartedTips{
				UserName:    user.Name,
				ProjectsURL: urls.To(ctx, "/projects"),
			})
		})
	}

	return nil
}
