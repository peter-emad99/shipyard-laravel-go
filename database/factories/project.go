package factories

import (
	"go.laravel.com/factory"

	"app/models"
)

var Project = factory.New(func(fake *factory.Faker) models.Project {
	desc := fake.Sentence()

	return models.Project{
		Name:        fake.Words(2),
		Description: &desc,
		Color:       fake.Pick(models.AllowedProjectColors...),
	}
}).For("owner", User)

func Archived(fake *factory.Faker, project *models.Project) {
	project.ArchivedAt = new(fake.Now())
}
