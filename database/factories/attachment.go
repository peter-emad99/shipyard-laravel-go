package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Attachment = factory.New(func(fake *factory.Faker) models.Attachment {
	return models.Attachment{
		Name: "notes.txt",
		Path: "attachments/sample.txt",
		Size: 128,
	}
}).For("task", Task).For("user", User)
