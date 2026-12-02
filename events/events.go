package events

import (
	"fmt"
	"time"

	"go.laravel.com/broadcast"

	"app/models"
)

type ProjectStats struct {
	Total      int       `json:"total"`
	Done       int       `json:"done"`
	Overdue    int       `json:"overdue"`
	Progress   int       `json:"progress"`
	ComputedAt time.Time `json:"computed_at"`
}

type TaskChanged struct {
	ProjectID int64  `json:"project_id"`
	TaskID    int64  `json:"task_id"`
	Action    string `json:"action"`
	ActorID   *int64 `json:"actor_id"`
	Actor     string `json:"actor"`
	Summary   string `json:"summary"`
}

func (e TaskChanged) BroadcastOn() []broadcast.Channel {
	channels := []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("projects.%d", e.ProjectID)),
	}
	if e.Action != "deleted" {
		channels = append(channels, broadcast.Private(fmt.Sprintf("tasks.%d", e.TaskID)))
	}
	return channels
}

type TaskDeleted struct {
	TaskID  int64  `json:"task_id"`
	ActorID *int64 `json:"actor_id"`
	Actor   string `json:"actor"`
}

func (e TaskDeleted) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("tasks.%d", e.TaskID)),
	}
}

type CommentPosted struct {
	TaskID  int64               `json:"task_id"`
	Comment models.CommentEntry `json:"comment"`
}

func (e CommentPosted) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("tasks.%d", e.TaskID)),
	}
}

type CommentDeleted struct {
	TaskID    int64 `json:"task_id"`
	CommentID int64 `json:"comment_id"`
}

func (e CommentDeleted) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("tasks.%d", e.TaskID)),
	}
}

type CommentLikesChanged struct {
	TaskID int64 `json:"task_id"`
}

func (e CommentLikesChanged) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("tasks.%d", e.TaskID)),
	}
}

type ProjectChanged struct {
	ProjectID int64  `json:"project_id"`
	ActorID   *int64 `json:"actor_id"`
	Actor     string `json:"actor"`
	Summary   string `json:"summary"`
}

func (e ProjectChanged) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("projects.%d", e.ProjectID)),
	}
}

type ProjectStatsRefreshed struct {
	ProjectID int64        `json:"project_id"`
	Stats     ProjectStats `json:"stats"`
}

func (e ProjectStatsRefreshed) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("projects.%d", e.ProjectID)),
	}
}

func (e ProjectStatsRefreshed) BroadcastProps() any {
	return map[string]any{
		"stats": e.Stats,
	}
}

type InboxUpdated struct {
	UserID int64 `json:"user_id"`
}

func (e InboxUpdated) BroadcastOn() []broadcast.Channel {
	return []broadcast.Channel{
		broadcast.Private(fmt.Sprintf("users.%d", e.UserID)),
	}
}

type TaskAssigned struct {
	TaskID     int64  `json:"task_id"`
	AssigneeID int64  `json:"assignee_id"`
	AssignedBy *int64 `json:"assigned_by"`
}

type TaskCompleted struct {
	TaskID      int64  `json:"task_id"`
	CompletedBy *int64 `json:"completed_by"`
}
