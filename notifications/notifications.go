package notifications

import (
	"fmt"

	"go.laravel.com/notification"

	"app/mails"
	"app/models"
)

type TaskAssignedNotice struct {
	TaskTitle   string
	ProjectName string
	AssignedBy  string
	TaskURL     string
}

func (n TaskAssignedNotice) Messages(_ *models.User) (notification.Messages, error) {
	return notification.Messages{
		Mail: mails.TaskAssigned{
			TaskTitle:   n.TaskTitle,
			ProjectName: n.ProjectName,
			AssignedBy:  n.AssignedBy,
			TaskURL:     n.TaskURL,
		},
		Channels: []any{
			InboxMessage{
				Title: fmt.Sprintf("Assigned: %s", n.TaskTitle),
				Body:  fmt.Sprintf("%s assigned you this task in %s.", n.AssignedBy, n.ProjectName),
				URL:   n.TaskURL,
			},
		},
	}, nil
}

type DueSoonNotice struct {
	Tasks    []models.Task
	TasksURL string
}

func (n DueSoonNotice) Messages(user *models.User) (notification.Messages, error) {
	msg := notification.Messages{
		Channels: []any{
			InboxMessage{
				Title: fmt.Sprintf("%d task(s) due tomorrow", len(n.Tasks)),
				Body:  "Check your upcoming tasks to stay ahead of tomorrow's deadlines.",
				URL:   n.TasksURL,
			},
		},
	}

	if user.Preferences.V.Digest {
		msg.Mail = mails.DueSoon{
			UserName: user.Name,
			Tasks:    n.Tasks,
			TasksURL: n.TasksURL,
		}
	}

	return msg, nil
}

type ReviewRequestedNotice struct {
	TaskTitle   string
	ProjectName string
	TaskURL     string
	ApproveURL  string
}

func (n ReviewRequestedNotice) Messages(_ *models.User) (notification.Messages, error) {
	return notification.Messages{
		Mail: mails.ReviewRequested{
			TaskTitle:   n.TaskTitle,
			ProjectName: n.ProjectName,
			TaskURL:     n.TaskURL,
			ApproveURL:  n.ApproveURL,
		},
		Channels: []any{
			InboxMessage{
				Title: fmt.Sprintf("Review requested: %s", n.TaskTitle),
				Body:  fmt.Sprintf("Your review is needed on %s in %s.", n.TaskTitle, n.ProjectName),
				URL:   n.TaskURL,
			},
		},
	}, nil
}

type InboxNotice struct {
	Title string
	Body  string
	URL   string
}

func (n InboxNotice) Messages(_ *models.User) (notification.Messages, error) {
	return notification.Messages{
		Channels: []any{
			InboxMessage{
				Title: n.Title,
				Body:  n.Body,
				URL:   n.URL,
			},
		},
	}, nil
}
