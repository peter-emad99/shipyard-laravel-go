package jobs

var All = []any{
	DeliverWebhook{},
	WriteExport{},
	EmailExport{},
	ExportFailed{},
	RefreshProjectStats{},
	SendDueReminders{},
	RemindAssignee{},
	DueRemindersFinished{},
	SnapshotProjects{},
}
