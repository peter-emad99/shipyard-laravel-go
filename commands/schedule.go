package commands

import (
	"context"

	"go.laravel.com/schedule"

	"app/jobs"
)

func Schedule(_ context.Context, s *schedule.Schedule) {
	s.Job(jobs.SendDueReminders{}).Name("due-reminders").DailyAt("08:00").OnOneRunner()
	s.Job(jobs.SnapshotProjects{}).Name("project-snapshots").DailyAt("23:55").OnOneRunner()
	s.Command("tasks:overdue --quiet").Hourly().WithoutOverlapping()
	s.Command("workflow:recover").EveryFiveMinutes()
	s.Command("workflow:prune").Daily()
	s.Command("queue:prune-batches --hours=48").Daily()
	s.Command("cache:prune").Daily()
	s.Command("inspire").Hourly()
}
