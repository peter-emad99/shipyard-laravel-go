package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/date"
)

type Comment struct {
	ID         int64     `json:"id"`
	TaskID     int64     `json:"task_id"`
	UserID     int64     `json:"user_id"`
	Body       string    `json:"body"`
	LikesCount int64     `json:"likes_count" db:",default"`
	CreatedAt  time.Time `json:"created_at"`
	UpdatedAt  time.Time `json:"updated_at"`

	Task *Task `json:"task,omitzero" model:"belongs_to"`
	User *User `json:"user,omitzero" model:"belongs_to"`
}

type CommentEntry struct {
	ID         int64       `json:"id"`
	Body       string      `json:"body"`
	LikesCount int64       `json:"likes_count"`
	User       UserSummary `json:"user"`
	When       string      `json:"when"`
	CreatedAt  time.Time   `json:"created_at"`
}

func (c Comment) Entry(ctx context.Context, user User) CommentEntry {
	return CommentEntry{
		ID:         c.ID,
		Body:       c.Body,
		LikesCount: c.LikesCount,
		User:       user.Summary(),
		When:       date.ForHumans(ctx, c.CreatedAt),
		CreatedAt:  c.CreatedAt,
	}
}

type CommentLike struct {
	ID        int64 `json:"id"`
	CommentID int64 `json:"comment_id"`
	UserID    int64 `json:"user_id"`

	Comment *Comment `json:"comment,omitzero" model:"belongs_to"`
	User    *User    `json:"user,omitzero" model:"belongs_to"`
}

func DeleteComment(comment *Comment) auth.Ability[User] {
	return func(user *User) error {
		if user.IsAdmin || user.ID == comment.UserID {
			return nil
		}

		return auth.Deny("You can only delete your own comments.")
	}
}
