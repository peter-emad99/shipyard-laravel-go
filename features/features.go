package features

import (
	"context"

	"go.laravel.com/feature"
	"go.laravel.com/lottery"

	"app/models"
)

var KanbanBoard = feature.Define("kanban_board", func(ctx context.Context, user *models.User) (bool, error) {
	return user.IsAdmin || lottery.Odds(1, 2).Draw(ctx), nil
})

var DashboardInsights = feature.Define("dashboard_insights", func(_ context.Context, user *models.User) (bool, error) {
	return user.EmailVerifiedAt != nil, nil
})

var MaintenanceBanner = feature.Define("maintenance_banner", func(_ context.Context, _ feature.Global) (bool, error) {
	return false, nil
})

var All = []feature.Definition{
	KanbanBoard,
	DashboardInsights,
	MaintenanceBanner,
}
