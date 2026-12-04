package routes

import (
	"net/http"
	"time"

	"go.laravel.com/auth"
	"go.laravel.com/config"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/middleware"
	"go.laravel.com/routing"
	"go.laravel.com/web"

	"app/features"
	"app/handlers/adminfeatures"
	"app/handlers/adminusers"
	"app/handlers/apitokens"
	"app/handlers/commentlikes"
	"app/handlers/dashboard"
	"app/handlers/emailverifications"
	"app/handlers/golessons"
	"app/handlers/learnsource"
	"app/handlers/mailpreviews"
	"app/handlers/newpasswords"
	"app/handlers/notifications"
	"app/handlers/othersessions"
	"app/handlers/passwordresetlinks"
	"app/handlers/passwords"
	"app/handlers/preferences"
	"app/handlers/profile"
	"app/handlers/projectarchives"
	"app/handlers/projectboard"
	"app/handlers/projectexports"
	"app/handlers/projectmembers"
	"app/handlers/projects"
	"app/handlers/projecttasks"
	"app/handlers/readnotifications"
	"app/handlers/registrations"
	"app/handlers/reports"
	"app/handlers/search"
	"app/handlers/sessions"
	"app/handlers/taskapprovals"
	"app/handlers/taskattachments"
	"app/handlers/taskchecklists"
	"app/handlers/taskcomments"
	"app/handlers/taskcompletions"
	"app/handlers/taskcopies"
	"app/handlers/taskreviews"
	"app/handlers/tasks"
	"app/handlers/welcome"
	appmw "app/middleware"
)

func Web(route *routing.Router, cfg *config.Config) {
	route.Get("/", welcome.Show).Name("home")
	route.Middleware(middleware.CacheHeaders{Public: true, MaxAge: 5 * time.Minute}).
		Inertia("/about", "About").WithHead(head.Head{Title: "About"})
	route.Inertia("/learn", "Learn/Index").WithHead(head.Head{Title: "Learning Hub"})
	route.Inertia("/learn/inertia", "Learn/Inertia").WithHead(head.Head{Title: "Inertia, concept by concept"})
	route.Get("/learn/source", learnsource.Show).Name("learn.source")
	route.Inertia("/compare", "Compare/Index").WithHead(head.Head{Title: "PHP vs Go"})
	route.Inertia("/language", "Language/Index").WithHead(head.Head{Title: "Go course"})
	route.Get("/language/{lesson}", golessons.Show).Name("language.show")
	route.Inertia("/tours", "Tours/Index").WithHead(head.Head{Title: "Code tours"})
	route.Get("/help", func(*web.Request) *web.Response {
		return inertia.Location("https://inertiajs.com/docs/v3")
	})
	route.PermanentRedirect("/docs", "/learn")

	if cfg.App.Debug {
		route.Middleware(auth.Authenticate{}).Group(func(route *routing.Router) {
			route.Get("/mail-preview/welcome", mailpreviews.Welcome).Name("mail-preview.welcome")
			route.Get("/mail-preview/due-soon", mailpreviews.DueSoon).Name("mail-preview.due-soon")
		})
	}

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

	route.Middleware(
		auth.Authenticate{},
		auth.RequireVerifiedEmail{},
		web.MiddlewareFunc(appmw.RememberActor),
	).WithHead(head.Head{Robots: "none"}).Group(func(route *routing.Router) {
		route.Get("/dashboard", dashboard.Show).Name("dashboard")

		route.Get("/projects", projects.Index).Name("projects.index")
		route.Post("/projects", projects.Store).Name("projects.store")
		route.Get("/projects/{project}", projects.Show).Name("projects.show")
		route.Get("/projects/{project}/edit", projects.Edit).Name("projects.edit")
		route.Put("/projects/{project}", projects.Update).Name("projects.update")
		route.Patch("/projects/{project}", projects.Update)
		route.Delete("/projects/{project}", projects.Destroy).Name("projects.destroy")

		route.Post("/projects/{project}/archive", projectarchives.Store).Name("projects.archive")
		route.Delete("/projects/{project}/archive", projectarchives.Destroy).Name("projects.unarchive")

		route.Get("/projects/{project}/members", projectmembers.Index).Name("projects.members.index")
		route.Post("/projects/{project}/members", projectmembers.Store).Name("projects.members.store")
		route.Delete("/projects/{project}/members/{member}", projectmembers.Destroy).Name("projects.members.destroy")

		route.Get("/projects/{project}/tasks", projecttasks.Index).Name("projects.tasks.index")
		route.Post("/projects/{project}/tasks", projecttasks.Store).Name("projects.tasks.store")

		route.Get("/projects/{project}/export", projectexports.Show).Name("projects.export.show")
		route.Post("/projects/{project}/export", projectexports.Store).
			Middleware(middleware.ThrottlePerMinute(2).WithBucket("exports")).
			Name("projects.export.store")

		route.Middleware(
			middleware.RequireFeature(features.KanbanBoard).Otherwise(func(r *web.Request) *web.Response {
				return web.Back().With("status", "The Kanban board feature is currently turned off for your account.")
			}),
		).Get("/projects/{project}/board", projectboard.Show).Name("projects.board")

		route.Get("/tasks", tasks.Index).Name("tasks.index")
		route.Get("/tasks/{task}", tasks.Show).Name("tasks.show")
		route.Put("/tasks/{task}", tasks.Update).Name("tasks.update")
		route.Patch("/tasks/{task}", tasks.Update)
		route.Delete("/tasks/{task}", tasks.Destroy).Name("tasks.destroy")

		route.Post("/tasks/{task}/completion", taskcompletions.Store).Name("tasks.complete")
		route.Delete("/tasks/{task}/completion", taskcompletions.Destroy).Name("tasks.reopen")
		route.Post("/tasks/{task}/copies", taskcopies.Store).Name("tasks.copies.store")
		route.Put("/tasks/{task}/checklist", taskchecklists.Update).Name("tasks.checklist.update")
		route.Post("/tasks/{task}/review", taskreviews.Store).Name("tasks.review.store")
		route.Get("/tasks/{task}/approvals/{reviewer}", taskapprovals.Show).Name("tasks.approvals.show")

		route.Post("/tasks/{task}/attachments", taskattachments.Store).Name("tasks.attachments.store")
		route.Get("/attachments/{attachment}", taskattachments.Show).Name("attachments.show")
		route.Delete("/attachments/{attachment}", taskattachments.Destroy).Name("attachments.destroy")

		route.Post("/tasks/{task}/comments", taskcomments.Store).
			Middleware(middleware.ThrottlePerMinute(10).WithBucket("comments")).
			Name("tasks.comments.store")
		route.Delete("/comments/{comment}", taskcomments.Destroy).Name("comments.destroy")

		route.Post("/comments/{comment}/like", commentlikes.Store).Name("comments.like")
		route.Delete("/comments/{comment}/like", commentlikes.Destroy).Name("comments.unlike")

		route.Get("/notifications", notifications.Index).Name("notifications.index")
		route.Post("/notifications/read", readnotifications.Store).Name("notifications.read")

		route.Get("/reports", reports.Index).Middleware(web.MiddlewareFunc(appmw.WithoutSSR)).Name("reports.index")
		route.Get("/search", search.Index).Name("search.index")

		route.Middleware(web.MiddlewareFunc(appmw.EnsureAdmin), web.MiddlewareFunc(appmw.WithoutSSR)).Group(func(route *routing.Router) {
			route.Get("/admin/features", adminfeatures.Index).Name("admin.features.index")
			route.Put("/admin/features", adminfeatures.Update).Name("admin.features.update")
			route.Get("/admin/users", adminusers.Index).Name("admin.users.index")
		})
	})

	route.Fallback(func(*web.Request) *web.Response {
		return web.Abort(http.StatusNotFound)
	})
}
