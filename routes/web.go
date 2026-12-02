package routes

import (
	"net/http"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/handlers/apitokens"
	"app/handlers/emailverifications"
	"app/handlers/newpasswords"
	"app/handlers/othersessions"
	"app/handlers/passwordresetlinks"
	"app/handlers/passwords"
	"app/handlers/preferences"
	"app/handlers/profile"
	"app/handlers/registrations"
	"app/handlers/sessions"
	"app/handlers/welcome"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")
	route.Inertia("/about", "About").WithHead(head.Head{Title: "About"})
	route.Inertia("/learn", "Learn/Index").WithHead(head.Head{Title: "Learning Hub"})
	route.Inertia("/compare", "Compare/Index").WithHead(head.Head{Title: "PHP vs Go"})
	route.Inertia("/language", "Language/Index").WithHead(head.Head{Title: "Go for Laravel Developers"})
	route.Get("/help", func(*web.Request) *web.Response {
		return inertia.Location("https://inertiajs.com/docs/v3")
	})
	route.Get("/docs", func(*web.Request) *web.Response {
		return web.Redirect("/learn").WithStatus(http.StatusMovedPermanently)
	})

	route.Middleware(auth.RedirectIfAuthenticated{}).Group(func(route *routing.Router) {
		route.Get("/register", registrations.Create).Name("register")
		route.Post("/register", registrations.Store).
			Middleware(middleware.ThrottlePerMinute(10).WithBucket("register"))

		route.Get("/login", sessions.Create).Name("login")
		route.Post("/login", sessions.Store)

		route.Get("/forgot-password", passwordresetlinks.Create).Name("password.request")
		route.Post("/forgot-password", passwordresetlinks.Store).
			Middleware(middleware.ThrottlePerMinute(3).WithBucket("password-reset"))

		route.Get("/reset-password/{token}", newpasswords.Create).Name("password.reset")
		route.Post("/reset-password", newpasswords.Store).Name("password.store")
	})

	route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
		route.Post("/logout", sessions.Destroy).Name("logout")

		route.Get("/verify-email", emailverifications.Show).Name("verification.notice")
		route.Post("/verify-email", emailverifications.Store).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("verification-resend")).
			Name("verification.send")
		route.Get("/verify-email/{id}/{hash}", emailverifications.Verify).
			Middleware(middleware.ThrottlePerMinute(6).WithBucket("verification-verify")).
			Name("verification.verify")

		route.Get("/profile", profile.Edit).Name("profile.edit")
		route.Post("/profile", profile.Update).Name("profile.update")
		route.Delete("/profile", profile.Destroy).Name("profile.destroy")

		route.Put("/password", passwords.Update).Name("password.update")
		route.Delete("/other-sessions", othersessions.Destroy).Name("other-sessions.destroy")
		route.Patch("/preferences", preferences.Update).Name("preferences.update")

		route.Post("/api-token", apitokens.Store).
			Middleware(middleware.ThrottlePerMinute(5).WithBucket("api-token")).
			Name("api-token.store")
		route.Delete("/api-token", apitokens.Destroy).Name("api-token.destroy")
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
