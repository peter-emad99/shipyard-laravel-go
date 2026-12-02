package mails

import (
	"fmt"

	"go.laravel.com/mail"

	"app/models"
)

type Welcome struct {
	UserName     string
	DashboardURL string
}

func (m Welcome) Build() mail.Message {
	return mail.Message{
		Subject: "Welcome to Shipyard",
		View:    "mails.welcome",
		Data:    m,
	}
}

type GettingStartedTips struct {
	UserName    string
	ProjectsURL string
}

func (m GettingStartedTips) Build() mail.Message {
	return mail.Message{
		Subject: "Quick tips to get started in Shipyard",
		View:    "mails.getting-started-tips",
		Data:    m,
	}
}

type TaskAssigned struct {
	TaskTitle   string
	ProjectName string
	AssignedBy  string
	TaskURL     string
}

func (m TaskAssigned) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("Assigned to you: %s", m.TaskTitle),
		View:    "mails.task-assigned",
		Data:    m,
	}
}

type DueSoon struct {
	UserName string
	Tasks    []models.Task
	TasksURL string
}

func (m DueSoon) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("You have %d task(s) due tomorrow", len(m.Tasks)),
		View:    "mails.due-soon",
		Data:    m,
	}
}

type ReviewRequested struct {
	TaskTitle   string
	ProjectName string
	TaskURL     string
	ApproveURL  string
}

func (m ReviewRequested) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("Review requested: %s", m.TaskTitle),
		View:    "mails.review-requested",
		Data:    m,
	}
}

type ExportReady struct {
	ProjectName string
	ProjectSlug string
	RowCount    int
	FilePath    string
}

func (m ExportReady) Build() mail.Message {
	return mail.Message{
		Subject: fmt.Sprintf("Export ready: %s", m.ProjectName),
		View:    "mails.export-ready",
		Data:    m,
		Attachments: []mail.Attachment{
			mail.AttachDisk("local", m.FilePath).As(m.ProjectSlug + "-tasks.csv").WithMime("text/csv"),
		},
	}
}
