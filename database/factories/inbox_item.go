package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var InboxItem = factory.New(func(fake *factory.Faker) models.InboxItem {
	return models.InboxItem{
		Title: fake.Sentence(),
		Body:  fake.Paragraph(),
	}
}).For("user", User)
