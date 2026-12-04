package bootstrap

import (
	"context"
	"errors"
	"fmt"
	"net/http"

	laravel "go.laravel.com"
	"go.laravel.com/auth"
	"go.laravel.com/broadcast"
	"go.laravel.com/config"
	"go.laravel.com/db"
	"go.laravel.com/db/sqlite"
	"go.laravel.com/feature"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/notification"
	"go.laravel.com/rate"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/actions"
	"app/commands"
	"app/database/migrations"
	"app/database/schema"
	"app/database/seeders"
	"app/events"
	"app/features"
	"app/jobs"
	"app/listeners"
	appmw "app/middleware"
	"app/models"
	"app/notifications"
	"app/resources"
	"app/routes"
	"app/services"
	"app/support"
	"app/workflows"
)

func init() {
	actions.OnReviewEntered = workflows.StartTaskReview
	actions.OnReviewLeft = workflows.CancelTaskReview
}

func Options() laravel.Options {
	return laravel.Options{
		Routes: laravel.Routes{
			Web:      routes.Web,
			API:      routes.API,
			Channels: routes.Channels,
			Health:   "/up",
		},
		Middleware: func(m *laravel.Middleware, cfg *config.Config) {
			m.Global.Append(web.MiddlewareFunc(appmw.ServerTiming))
			m.Web.Append(auth.Session[models.User]{Username: "email"})

			m.Web.Append(inertia.Middleware{
				Share:          share,
				ErrorPage:      "Error",
				EncryptHistory: true,
			})
			m.Web.Append(web.MiddlewareFunc(appmw.RootTheme))
		},
		Errors: web.Errors{
			Render:  renderError,
			Respond: finishError,
		},
		Head: head.Config{
			Defaults: head.Head{
				Description: "Shipyard — a real-time team task tracker and interactive guided tour of Laravel for Go + Inertia v3.",
				Canonical:   head.CurrentURL(),
				Type:        "website",
				SiteName:    "Shipyard",
			},
			Errors: func(int) head.Head {
				return head.Head{Robots: "noindex, follow"}
			},
		},
		Password: rule.Password.Min(8).Letters().Numbers(),
		Views:    resources.Views,

		Drivers:              []db.Driver{sqlite.Driver},
		Migrations:           migrations.All,
		Schema:               schema.Dumps,
		Seeders:              seeders.All,
		Morphs:               []any{models.Project{}, models.Task{}},
		Searchable:           []any{models.Task{}},
		Features:             features.All,
		Workflows:            workflows.All,
		NotificationChannels: []notification.Channel{notifications.InboxChannel},

		Commands:  commands.All,
		Schedule:  commands.Schedule,
		Listeners: listeners.All,
		Jobs:      jobs.All,

		Services: laravel.BuildServices(services.New),
	}
}

func share(r *web.Request) (inertia.Props, error) {
	user := models.CurrentUser(r)

	authProp := map[string]any{
		"user":        nil,
		"is_admin":    false,
		"verified":    false,
		"preferences": nil,
	}

	globalFlags, err := feature.All(r)
	if err != nil {
		return nil, err
	}

	featureProps := map[string]any{
		"maintenance_banner": globalFlags["maintenance_banner"] == true,
		"kanban_board":       false,
		"dashboard_insights": false,
	}

	props := inertia.Props{
		"name":   config.From(r).App.Name,
		"status": r.Session().Get("status"),
		"auth":   authProp,
		// A partial reload such as a poll still refreshes the flags, so a flag an
		// admin turns off disappears without a full visit.
		"features": inertia.Always(featureProps),
	}

	if user != nil {
		authProp["user"] = user.Summary()
		authProp["is_admin"] = user.IsAdmin
		authProp["verified"] = user.EmailVerifiedAt != nil
		authProp["preferences"] = user.Preferences.V

		userFlags, err := feature.For(user).All(r)
		if err != nil {
			return nil, err
		}
		for name, val := range userFlags {
			featureProps[name] = val
		}

		userID := user.ID
		userChannel := broadcast.Private(fmt.Sprintf("users.%d", userID))
		props["unread"] = inertia.Lazy(func(ctx context.Context) (int, error) {
			return models.UnreadInboxCount(ctx, userID)
		}).LiveOn(userChannel, events.InboxUpdated{})
		props["project_colors"] = inertia.Once(models.AllowedProjectColors)
		props["recent_projects"] = inertia.Lazy(func(context.Context) ([]support.RecentProject, error) {
			return support.RecentProjects(r), nil
		})
	}

	return props, nil
}

func renderError(r *web.Request, err error) *web.Response {
	if r.ExpectsJSON() {
		return nil
	}

	if tooMany, ok := errors.AsType[*rate.TooManyAttemptsError](err); ok {
		head.ErrorPage(r, http.StatusTooManyRequests)
		seconds := max(int(tooMany.RetryAfter.Seconds()), 1)
		return inertia.Render("Errors/TooManyAttempts", inertia.Props{
			"seconds": seconds,
		}).WithStatus(http.StatusTooManyRequests)
	}

	return nil
}

func finishError(r *web.Request, res *web.Response, _ error) *web.Response {
	if res.Status == 419 && r.Header.Get("X-Inertia") != "" {
		return web.Back().
			WithStatus(http.StatusSeeOther).
			With("status", "The page expired. Please try again.")
	}

	return res
}
