package preferences

import (
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UpdatePreferencesForm struct {
	Theme        validation.Sometimes[string] `json:"theme"`
	Digest       validation.Sometimes[bool]   `json:"digest"`
	LearningMode validation.Sometimes[bool]   `json:"learning_mode"`
}

func (f *UpdatePreferencesForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Theme, rule.In("system", "light", "dark")),
	)
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	form, err := r.Validate[UpdatePreferencesForm]()
	if err != nil {
		return web.Fail(err)
	}

	prefs := user.Preferences.V
	if form.Theme.Present {
		prefs.Theme = form.Theme.Value
	}
	if form.Digest.Present {
		prefs.Digest = form.Digest.Value
	}
	if form.LearningMode.Present {
		prefs.LearningMode = form.LearningMode.Value
	}

	if err := model.Update(r, user, db.Values{
		"preferences": db.NewJSON(prefs),
	}); err != nil {
		return web.Fail(err)
	}

	return web.Back()
}
