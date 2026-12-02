package adminfeatures

import (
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

	kanban, err := feature.For(user).Active(r, features.KanbanBoard)
	if err != nil {
		return web.Fail(err)
	}
	insights, err := feature.For(user).Active(r, features.DashboardInsights)
	if err != nil {
		return web.Fail(err)
	}
	maintenance, err := feature.Active(r, features.MaintenanceBanner)
	if err != nil {
		return web.Fail(err)
	}

	head.Merge(r, head.Head{Title: "Feature Flags"})

	return inertia.Render("Admin/Features", inertia.Props{
		"mine": map[string]bool{
			"kanban_board":       kanban,
			"dashboard_insights": insights,
			"maintenance_banner": maintenance,
		},
		"everyone": map[string]bool{
			"maintenance_banner": maintenance,
		},
	})
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	form, err := r.Validate[UpdateFeatureForm]()
	if err != nil {
		return web.Fail(err)
	}

	var opErr error
	switch form.Feature {
	case "maintenance_banner":
		if form.Enabled {
			opErr = feature.Activate(r, features.MaintenanceBanner)
		} else {
			opErr = feature.Deactivate(r, features.MaintenanceBanner)
		}
	case "kanban_board":
		if form.Scope == "everyone" {
			if form.Enabled {
				opErr = feature.ForEveryone().Activate(r, features.KanbanBoard)
			} else {
				opErr = feature.ForEveryone().Deactivate(r, features.KanbanBoard)
			}
		} else {
			if form.Enabled {
				opErr = feature.For(user).Activate(r, features.KanbanBoard)
			} else {
				opErr = feature.For(user).Deactivate(r, features.KanbanBoard)
			}
		}
	case "dashboard_insights":
		if form.Scope == "everyone" {
			if form.Enabled {
				opErr = feature.ForEveryone().Activate(r, features.DashboardInsights)
			} else {
				opErr = feature.ForEveryone().Deactivate(r, features.DashboardInsights)
			}
		} else {
			if form.Enabled {
				opErr = feature.For(user).Activate(r, features.DashboardInsights)
			} else {
				opErr = feature.For(user).Deactivate(r, features.DashboardInsights)
			}
		}
	}

	if opErr != nil {
		return web.Fail(opErr)
	}

	inertia.Flash(r, "toast", "Feature flag updated.")
	return web.Back()
}
