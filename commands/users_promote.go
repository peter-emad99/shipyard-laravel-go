package commands

import (
	"context"
	"fmt"
	"strings"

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
		{Name: "email", Description: "Email address of the user to promote", Required: false},
	}
}

func (*PromoteUser) Run(ctx context.Context, c *console.Console) error {
	var email string
	if len(c.Args) > 0 {
		email = strings.TrimSpace(c.Args[0])
	}

	if email == "" {
		emails, err := db.Table("users").Where("is_admin", "=", false).Pluck[string](ctx, "email")
		if err != nil {
			return err
		}

		email, err = c.Ask(ctx, "Which user should become an admin?",
			console.Placeholder("alice@example.com"),
			console.Required(),
			console.SuggestFunc(func(input string) []string {
				var matches []string
				lower := strings.ToLower(input)
				for _, e := range emails {
					if strings.Contains(strings.ToLower(e), lower) {
						matches = append(matches, e)
					}
				}
				return matches
			}),
		)
		if err != nil {
			return err
		}
	}

	user, err := model.Query[models.User]().WhereEq("email", strings.ToLower(email)).First(ctx)
	if err != nil {
		return fmt.Errorf("user %q not found: %w", email, err)
	}

	if user.IsAdmin {
		c.Info(fmt.Sprintf("%s (%s) is already an admin.", user.Name, user.Email))
		return nil
	}

	if len(c.Args) == 0 {
		confirmed, err := c.Confirm(ctx, fmt.Sprintf("Promote %s (%s) to administrator?", user.Name, user.Email), false)
		if err != nil || !confirmed {
			return err
		}
	}

	if err := model.Update(ctx, &user, db.Values{"is_admin": true}); err != nil {
		return err
	}

	c.Success(fmt.Sprintf("Promoted %s (%s) to admin.", user.Name, user.Email))
	return nil
}
