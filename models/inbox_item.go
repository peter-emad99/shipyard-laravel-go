package models

import (
	"context"
	"time"

	"go.laravel.com/model"
)

type InboxItem struct {
	ID        int64      `json:"id"`
	UserID    int64      `json:"user_id"`
	Title     string     `json:"title"`
	Body      string     `json:"body"`
	URL       *string    `json:"url"`
	ReadAt    *time.Time `json:"read_at"`
	CreatedAt time.Time  `json:"created_at"`
	UpdatedAt time.Time  `json:"updated_at"`

	User *User `json:"user,omitzero" model:"belongs_to"`
}

func UnreadInboxCount(ctx context.Context, userID int64) (int, error) {
	return model.Query[InboxItem]().
		WhereEq("user_id", userID).
		WhereNull("read_at").
		Count(ctx)
}
