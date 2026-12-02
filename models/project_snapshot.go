package models

import "go.laravel.com/date"

type ProjectSnapshot struct {
	ProjectID int64     `json:"project_id"`
	Day       date.Date `json:"day"`
	OpenTasks int64     `json:"open_tasks"`
	DoneTasks int64     `json:"done_tasks"`
}
