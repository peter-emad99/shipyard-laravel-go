package routes

import (
	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"

	"app/handlers/api"
	"app/support"
)

func API(route *routing.Router, cfg *config.Config) {
	route.Get("/version", api.Version)

	route.Middleware(
		auth.Via(support.AuthenticateBearer),
		middleware.ThrottlePerMinute(60).WithBucket("api"),
	).Group(func(route *routing.Router) {
		route.Get("/me", api.Me)
		route.Get("/tasks", api.Tasks)
		route.Post("/tasks/{task}/completion", api.CompleteTask)
	})
}
