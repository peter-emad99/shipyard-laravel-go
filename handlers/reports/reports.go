package reports

import (
	"context"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
	appreports "app/reports"
)

// Page lists the report's props with their types, so the compiler checks
// them instead of a map of strings.
type Page struct {
	DailyThroughput *inertia.Prop `json:"daily_throughput"`
	Trend           *inertia.Prop `json:"trend"`
	Workload        *inertia.Prop `json:"workload"`
	Leaderboard     *inertia.Prop `json:"leaderboard"`
	NeedsAttention  *inertia.Prop `json:"needs_attention"`
	LatestActivity  *inertia.Prop `json:"latest_activity"`
}

func (Page) Component() string { return "Reports/Index" }

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	head.Merge(r, head.Head{Title: "Reports"})

	return inertia.RenderPage(Page{
		DailyThroughput: inertia.Defer(func(ctx context.Context) ([]appreports.ThroughputPoint, error) {
			return appreports.DailyThroughput(ctx, user)
		}, "charts"),
		Trend: inertia.Defer(func(ctx context.Context) ([]appreports.TrendPoint, error) {
			return appreports.Trend(ctx, user)
		}, "charts"),
		Workload: inertia.Defer(func(ctx context.Context) ([]appreports.WorkloadPoint, error) {
			return appreports.Workload(ctx, user)
		}, "charts"),
		Leaderboard: inertia.Defer(func(ctx context.Context) ([]appreports.LeaderboardEntry, error) {
			return appreports.Leaderboard(ctx, user)
		}, "lists"),
		NeedsAttention: inertia.Defer(func(ctx context.Context) ([]appreports.AttentionItem, error) {
			return appreports.NeedsAttention(ctx, user)
		}, "lists"),
		LatestActivity: inertia.Defer(func(ctx context.Context) ([]appreports.LatestProjectActivity, error) {
			return appreports.LatestActivity(ctx, user)
		}, "lists"),
	})
}
