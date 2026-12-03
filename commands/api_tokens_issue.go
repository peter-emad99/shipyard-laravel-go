package commands

import (
	"context"
	"fmt"
	"strings"

	laravel "go.laravel.com"
	"go.laravel.com/console"
	"go.laravel.com/model"

	"app/models"
	"app/support"
)

type IssueAPIToken struct{}

func (*IssueAPIToken) Name() string {
	return "api-tokens:issue"
}

func (*IssueAPIToken) Description() string {
	return "Generate a personal bearer API token for a user"
}

func (*IssueAPIToken) Arguments() []laravel.Argument {
	return []laravel.Argument{
		{Name: "email", Description: "Email address of the user", Required: true},
	}
}

func (*IssueAPIToken) Run(ctx context.Context, c *console.Console) error {
	email := strings.ToLower(strings.TrimSpace(c.Args[0]))
	user, err := model.Query[models.User]().WhereEq("email", email).First(ctx)
	if err != nil {
		return fmt.Errorf("user %q not found: %w", email, err)
	}

	plain, err := support.IssueAPIToken(ctx, &user)
	if err != nil {
		return err
	}

	c.Success(fmt.Sprintf("Issued API token for %s (%s)", user.Name, user.Email))
	c.Note(fmt.Sprintf("%s\n\ncurl -H \"Authorization: Bearer %s\" http://localhost:8000/api/me", plain, plain), "Personal API Token")
	return nil
}
