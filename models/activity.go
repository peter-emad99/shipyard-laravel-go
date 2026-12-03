package models

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/date"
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

type ActivitySubject struct {
	Kind  string `json:"kind"`
	Title string `json:"title"`
	URL   string `json:"url"`
}

type ActivityEntry struct {
	ID          int64           `json:"id"`
	Description string          `json:"description"`
	When        string          `json:"when"`
	CreatedAt   time.Time       `json:"created_at"`
	User        *UserSummary    `json:"user"`
	Subject     ActivitySubject `json:"subject"`
}

func DescribeActivity(ctx context.Context, a Activity) ActivityEntry {
	var user *UserSummary
	if a.User != nil {
		summary := a.User.Summary()
		user = &summary
	}

	subject := ActivitySubject{
		Kind:  a.SubjectType,
		Title: fmt.Sprintf("#%d", a.SubjectID),
		URL:   "/dashboard",
	}

	switch s := a.Subject.(type) {
	case *Project:
		if s != nil {
			subject = ActivitySubject{Kind: "project", Title: s.Name, URL: "/projects/" + s.Slug}
		}
	case *Task:
		if s != nil {
			subject = ActivitySubject{Kind: "task", Title: s.Title, URL: fmt.Sprintf("/tasks/%d", s.ID)}
		}
	}

	return ActivityEntry{
		ID:          a.ID,
		Description: a.Description,
		When:        date.ForHumans(ctx, a.CreatedAt),
		CreatedAt:   a.CreatedAt,
		User:        user,
		Subject:     subject,
	}
}

func DescribeActivities(ctx context.Context, list []Activity) []ActivityEntry {
	entries := make([]ActivityEntry, 0, len(list))
	for _, a := range list {
		entries = append(entries, DescribeActivity(ctx, a))
	}
	return entries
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
