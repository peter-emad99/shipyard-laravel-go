package reports

import (
	"context"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
	appreports "app/reports"
)

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	head.Merge(r, head.Head{Title: "Reports"})

	return inertia.Render("Reports/Index", inertia.Props{
		"daily_throughput": inertia.Defer(func(ctx context.Context) ([]appreports.ThroughputPoint, error) {
			return appreports.DailyThroughput(ctx, user)
		}, "charts"),
		"trend": inertia.Defer(func(ctx context.Context) ([]appreports.TrendPoint, error) {
			return appreports.Trend(ctx, user)
		}, "charts"),
		"workload": inertia.Defer(func(ctx context.Context) ([]appreports.WorkloadPoint, error) {
			return appreports.Workload(ctx, user)
		}, "charts"),
		"leaderboard": inertia.Defer(func(ctx context.Context) ([]appreports.LeaderboardEntry, error) {
			return appreports.Leaderboard(ctx, user)
		}, "lists"),
		"needs_attention": inertia.Defer(func(ctx context.Context) ([]appreports.AttentionItem, error) {
			return appreports.NeedsAttention(ctx, user)
		}, "lists"),
		"latest_activity": inertia.Defer(func(ctx context.Context) ([]appreports.LatestProjectActivity, error) {
			return appreports.LatestActivity(ctx, user)
		}, "lists"),
	})
}
