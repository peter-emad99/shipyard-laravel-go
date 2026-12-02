package models

import (
	"context"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/feature"
	"go.laravel.com/mail"
	"go.laravel.com/model"
)

type Preferences struct {
	Theme        string `json:"theme"`
	Digest       bool   `json:"digest"`
	LearningMode bool   `json:"learning_mode"`
}

func DefaultPreferences() Preferences {
	return Preferences{
		Theme:        "system",
		Digest:       true,
		LearningMode: true,
	}
}

type UserSummary struct {
	ID        int64   `json:"id"`
	Name      string  `json:"name"`
	Email     string  `json:"email"`
	AvatarURL *string `json:"avatar_url"`
}

type User struct {
	ID              int64                 `json:"id"`
	Name            string                `json:"name"`
	Email           string                `json:"email"`
	EmailVerifiedAt *time.Time            `json:"email_verified_at"`
	Password        string                `json:"-"`
	RememberToken   *string               `json:"-"`
	AvatarPath      *string               `json:"avatar_path"`
	IsAdmin         bool                  `json:"is_admin" db:",default"`
	APIToken        *string               `json:"-"`
	Preferences     db.JSON[Preferences]  `json:"preferences" db:",default"`
	CreatedAt       time.Time             `json:"created_at"`
	UpdatedAt       time.Time             `json:"updated_at"`

	Projects           []UserProject `json:"projects,omitzero" model:"belongs_to_many,table=project_user,parent_column=user_id,related_column=project_id"`
	AssignedTasks      []Task        `json:"assigned_tasks,omitzero" model:"has_many,foreign_key=assignee_id"`
	OpenTasks          []Task        `json:"open_tasks,omitzero" model:"has_many,foreign_key=assignee_id,scope=Open"`
	ProjectsCount      *int          `json:"projects_count,omitzero" model:"count"`
	AssignedTasksCount *int          `json:"assigned_tasks_count,omitzero" model:"count"`
	OpenTasksCount     *int          `json:"open_tasks_count,omitzero" model:"count"`
}

func (u *User) Creating(_ context.Context) error {
	if u.Preferences.V.Theme == "" {
		u.Preferences = db.NewJSON(DefaultPreferences())
	}

	return nil
}

func (u User) AvatarURL() *string {
	if u.AvatarPath == nil || *u.AvatarPath == "" {
		return nil
	}

	url := "/storage/" + *u.AvatarPath
	return &url
}

func (u User) Summary() UserSummary {
	return UserSummary{
		ID:        u.ID,
		Name:      u.Name,
		Email:     u.Email,
		AvatarURL: u.AvatarURL(),
	}
}

func (u User) MailAddress() mail.Address {
	return mail.Addr(u.Email, u.Name)
}

func (u User) FeatureScope() string {
	return feature.KeyOf("User", u.ID)
}

func (u User) InboxUserID() int64 {
	return u.ID
}

func CurrentUser(ctx context.Context) *User {
	return auth.User[User](ctx)
}

func (Task) Open(q *model.Builder[Task]) *model.Builder[Task] {
	return q.WhereNull("completed_at")
}
