package models

import (
	"context"
	"time"

	"go.laravel.com/model"
)

type Subject interface{ subject() }

type Activity struct {
	ID          int64     `json:"id"`
	UserID      *int64    `json:"user_id"`
	SubjectType string    `json:"subject_type"`
	SubjectID   int64     `json:"subject_id"`
	Description string    `json:"description"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`

	User    *User   `json:"user,omitzero" model:"belongs_to"`
	Subject Subject `json:"subject,omitzero" model:"morph_to"`
}

func RecordProjectActivity(ctx context.Context, projectID int64, userID *int64, description string) error {
	activity := Activity{
		UserID:      userID,
		SubjectType: "project",
		SubjectID:   projectID,
		Description: description,
	}

	return model.Create(ctx, &activity)
}

func RecordTaskActivity(ctx context.Context, taskID int64, userID *int64, description string) error {
	activity := Activity{
		UserID:      userID,
		SubjectType: "task",
		SubjectID:   taskID,
		Description: description,
	}

	return model.Create(ctx, &activity)
}
