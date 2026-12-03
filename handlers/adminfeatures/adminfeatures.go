package adminfeatures

import (
	"net/http"

	"go.laravel.com/feature"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/features"
	"app/models"
)

type UpdateFeatureForm struct {
	Feature string `json:"feature"`
	Scope   string `json:"scope"`
	Enabled bool   `json:"enabled"`
}

func (f *UpdateFeatureForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Feature, rule.Required, rule.In("kanban_board", "dashboard_insights", "maintenance_banner")),
		rule.Field(&f.Scope, rule.Required, rule.In("me", "everyone")),
	)
}

func Index(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	mine, err := feature.For(user).All(r)
	if err != nil {
		return web.Fail(err)
	}
	everyone, err := feature.All(r)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Feature Flags"})

	return inertia.Render("Admin/Features", inertia.Props{
		"mine":     mine,
		"everyone": everyone,
	})
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	form, err := r.Validate[UpdateFeatureForm]()
	if err != nil {
		return web.Fail(err)
	}

	flag, ok := feature.Find(r, form.Feature)
	if !ok {
		return web.Abort(http.StatusNotFound)
	}

	var opErr error
	switch {
	case form.Feature == "maintenance_banner":
		if form.Enabled {
			opErr = feature.Activate(r, features.MaintenanceBanner)
		} else {
			opErr = feature.Deactivate(r, features.MaintenanceBanner)
		}
	case form.Scope == "everyone":
		opErr = toggleForEveryone(r, form.Feature, form.Enabled)
	default:
		opErr = feature.For(user).Set(r, flag, form.Enabled)
	}

	if opErr != nil {
		return web.Fail(opErr)
	}

	inertia.Flash(r, "toast", "Feature flag updated.")
	return web.Back()
}

func toggleForEveryone(r *web.Request, name string, enabled bool) error {
	switch name {
	case "kanban_board":
		if enabled {
			return feature.ForEveryone().Activate(r, features.KanbanBoard)
		}
		return feature.ForEveryone().Deactivate(r, features.KanbanBoard)
	case "dashboard_insights":
		if enabled {
			return feature.ForEveryone().Activate(r, features.DashboardInsights)
		}
		return feature.ForEveryone().Deactivate(r, features.DashboardInsights)
	default:
		return nil
	}
}
