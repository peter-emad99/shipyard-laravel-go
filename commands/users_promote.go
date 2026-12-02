package commands

import (
	"context"
	"fmt"

	laravel "go.laravel.com"
	"go.laravel.com/console"
	"go.laravel.com/db"
	"go.laravel.com/model"

	"app/models"
)

type PromoteUser struct{}

func (*PromoteUser) Name() string {
	return "users:promote"
}

func (*PromoteUser) Description() string {
	return "Grant administrator access to a user"
}

func (*PromoteUser) Arguments() []laravel.Argument {
	return []laravel.Argument{
		{Name: "email", Description: "Email address of the user to promote", Required: true},
	}
}

func (*PromoteUser) Run(ctx context.Context, c *console.Console) error {
	email := c.Args[0]
	user, err := model.Query[models.User]().WhereEq("email", email).First(ctx)
	if err != nil {
		return fmt.Errorf("user %q not found: %w", email, err)
	}

	if user.IsAdmin {
		c.Info(fmt.Sprintf("%s (%s) is already an admin.", user.Name, user.Email))
		return nil
	}

	if err := model.Update(ctx, &user, db.Values{"is_admin": true}); err != nil {
		return err
	}

	c.Info(fmt.Sprintf("Promoted %s (%s) to admin.", user.Name, user.Email))
	return nil
}
