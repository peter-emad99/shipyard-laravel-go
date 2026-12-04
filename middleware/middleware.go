package middleware

import (
	"fmt"
	"net/http"
	"time"

	"go.laravel.com/config"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
	"app/support"
)

func RememberActor(r *web.Request, next web.Next) *web.Response {
	if user := models.CurrentUser(r); user != nil {
		r = r.WithContext(support.WithActor(r.Context(), user.ID))
	}

	return next(r)
}

func EnsureAdmin(r *web.Request, next web.Next) *web.Response {
	user := models.CurrentUser(r)
	if user == nil || !user.IsAdmin {
		return web.Abort(http.StatusNotFound)
	}

	return next(r)
}

// RootTheme hands the signed-in user's theme to the root view, so the first
// HTML already has the right colours on a browser that has never stored them.
func RootTheme(r *web.Request, next web.Next) *web.Response {
	if user := models.CurrentUser(r); user != nil {
		inertia.ViewData(r, "theme", user.Preferences.V.Theme)
	}

	return next(r)
}

// WithoutSSR leaves signed-in, chart-heavy pages to the browser: nobody indexes
// them, so rendering them in Node first only adds work.
func WithoutSSR(r *web.Request, next web.Next) *web.Response {
	inertia.WithoutSSR(r)

	return next(r)
}

func ServerTiming(r *web.Request, next web.Next) *web.Response {
	if !config.From(r).App.Debug {
		return next(r)
	}

	start := time.Now()
	res := next(r)
	dur := float64(time.Since(start).Microseconds()) / 1000.0

	return res.WithHeader("Server-Timing", fmt.Sprintf("app;dur=%.1f", dur))
}
