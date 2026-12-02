package factories

import (
	"go.laravel.com/date"
	"go.laravel.com/factory"

	"app/models"
)

var Task = factory.New(func(fake *factory.Faker) models.Task {
	return models.Task{
		Title:    fake.Sentence(),
		Body:     fake.Paragraph(),
		Status:   models.TaskStatus(fake.Pick(string(models.StatusTodo), string(models.StatusInProgress), string(models.StatusReview))),
		Priority: models.Priority(fake.Pick(string(models.PriorityLow), string(models.PriorityMedium), string(models.PriorityHigh), string(models.PriorityUrgent))),
	}
}).For("project", Project).For("creator", User)

func Done(fake *factory.Faker, task *models.Task) {
	task.Status = models.StatusDone
	task.CompletedAt = new(fake.Now())
}

func DueInDays(days int) func(*factory.Faker, *models.Task) {
	return func(fake *factory.Faker, task *models.Task) {
		d := date.Of(fake.Now()).AddDays(days)
		task.DueOn = &d
	}
}
