package migrations

import (
	"context"

	"go.laravel.com/schema"
)

func createShipyardTables(ctx context.Context) error {
	err := schema.Create(ctx, "projects", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("owner_id").References("users").CascadeOnDelete()
		table.String("name")
		table.String("slug").Unique()
		table.Text("description").Nullable()
		table.String("color").Default("indigo")
		table.String("webhook_url").Nullable()
		table.Text("webhook_secret").Nullable()
		table.Boolean("wait_for_checks").Default(false)
		table.Timestamp("archived_at").Nullable()
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "project_user", func(table *schema.Blueprint) {
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("role").Default("editor")
		table.Timestamps()

		table.Unique("project_id", "user_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "tasks", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.ForeignID("creator_id").References("users").CascadeOnDelete()
		table.ForeignID("assignee_id").Nullable().References("users").NullOnDelete()
		table.String("title")
		table.Text("body").Default("")
		table.String("status").Default("todo")
		table.String("priority").Default("medium")
		table.Date("due_on").Nullable()
		table.Timestamp("completed_at").Nullable()
		table.Timestamps()

		table.Index("project_id", "status")
		table.Index("assignee_id", "due_on")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "checklist_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("task_id").Constrained().CascadeOnDelete()
		table.String("title")
		table.Boolean("done").Default(false)
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "comments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("task_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.Text("body")
		table.BigInteger("likes_count").Default(0)
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "comment_likes", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("comment_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()

		table.Unique("comment_id", "user_id")
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "attachments", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("task_id").Constrained().CascadeOnDelete()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("name")
		table.String("path")
		table.BigInteger("size")
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "activities", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Nullable().References("users").NullOnDelete()
		table.Morphs("subject")
		table.String("description")
		table.Timestamps()
	})
	if err != nil {
		return err
	}

	err = schema.Create(ctx, "inbox_items", func(table *schema.Blueprint) {
		table.ID()
		table.ForeignID("user_id").Constrained().CascadeOnDelete()
		table.String("title")
		table.Text("body")
		table.String("url").Nullable()
		table.Timestamp("read_at").Nullable()
		table.Timestamps()

		table.Index("user_id", "read_at")
	})
	if err != nil {
		return err
	}

	return schema.Create(ctx, "project_snapshots", func(table *schema.Blueprint) {
		table.ForeignID("project_id").Constrained().CascadeOnDelete()
		table.Date("day")
		table.BigInteger("open_tasks").Default(0)
		table.BigInteger("done_tasks").Default(0)

		table.Unique("project_id", "day")
	})
}
