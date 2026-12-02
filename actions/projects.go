package actions

import (
	"context"
	"fmt"
	"time"

	"go.laravel.com/cache"
	"go.laravel.com/date"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/tracing"

	"app/events"
	"app/models"
)

func ProjectStatsCacheKey(projectID int64) string {
	return fmt.Sprintf("projects:%d:stats", projectID)
}

func DashboardStatsCacheKey(userID int64) string {
	return fmt.Sprintf("dashboard:%d:stats", userID)
}

func ForgetProjectStats(ctx context.Context, projectID int64) {
	_ = cache.Forget(ctx, ProjectStatsCacheKey(projectID))
}

func ForgetDashboardStats(ctx context.Context, userID int64) {
	_ = cache.Forget(ctx, DashboardStatsCacheKey(userID))
}

func ComputeProjectStats(ctx context.Context, projectID int64) (events.ProjectStats, error) {
	ctx, span := tracing.Start(ctx, "projects.compute_stats", "project_id", projectID)
	defer span.End()

	total, err := model.Query[models.Task]().WhereEq("project_id", projectID).Count(ctx)
	if err != nil {
		return events.ProjectStats{}, err
	}

	done, err := model.Query[models.Task]().WhereEq("project_id", projectID).WhereNotNull("completed_at").Count(ctx)
	if err != nil {
		return events.ProjectStats{}, err
	}

	today := date.Today(ctx)
	overdue, err := model.Query[models.Task]().
		WhereEq("project_id", projectID).
		WhereNull("completed_at").
		Where("due_on", "<", today).
		Count(ctx)
	if err != nil {
		return events.ProjectStats{}, err
	}

	progress := 0
	if total > 0 {
		progress = (done * 100) / total
	}

	return events.ProjectStats{
		Total:      total,
		Done:       done,
		Overdue:    overdue,
		Progress:   progress,
		ComputedAt: date.Now(ctx),
	}, nil
}

func GetProjectStats(ctx context.Context, projectID int64) (events.ProjectStats, error) {
	return cache.Remember(ctx, ProjectStatsCacheKey(projectID), 10*time.Minute, func(ctx context.Context) (events.ProjectStats, error) {
		return ComputeProjectStats(ctx, projectID)
	})
}

func CreateProject(ctx context.Context, owner *models.User, project *models.Project) error {
	project.OwnerID = owner.ID

	err := db.Transaction(ctx, func(ctx context.Context) error {
		if err := model.Create(ctx, project); err != nil {
			return err
		}

		if err := model.AttachWith(ctx, project, "members", map[int64]db.Values{
			owner.ID: {"role": string(models.RoleOwner)},
		}); err != nil {
			return err
		}

		return models.RecordProjectActivity(ctx, project.ID, &owner.ID, fmt.Sprintf("created project %s", project.Name))
	})
	if err != nil {
		return err
	}

	ForgetDashboardStats(ctx, owner.ID)
	return nil
}
