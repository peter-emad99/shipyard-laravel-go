package migrations

import (
	"context"

	"go.laravel.com/schema"
	"go.laravel.com/session"
)

func createUsersTable(ctx context.Context) error {
	err := schema.Create(ctx, "users", func(table *schema.Blueprint) {
		table.ID()
		table.String("name")
		table.String("email").Unique()
		table.Timestamp("email_verified_at").Nullable()
		table.String("password")
		table.RememberToken()
		table.String("avatar_path").Nullable()
		table.Boolean("is_admin").Default(false)
		table.String("api_token").Length(64).Nullable().Unique()
		table.JSON("preferences").Default(`{"theme":"system","digest":true,"learning_mode":true}`)
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	return session.CreateTable(ctx)
}
