package emailverifications

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
)

func Show(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.EmailVerifiedAt != nil {
		return web.Redirect("/dashboard")
	}

	return inertia.Render("auth/VerifyEmail", inertia.Props{
		"email": user.Email,
	})
}

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if user.EmailVerifiedAt != nil {
		return web.Redirect("/dashboard")
	}

	if err := auth.SendVerificationLink(r, user); err != nil {
		return web.Fail(err)
	}

	return web.Back().With("status", "A fresh verification link has been sent to your email address.")
}

func Verify(r *web.Request) *web.Response {
	if _, err := auth.VerifyEmail[models.User](r); err != nil {
		return web.Redirect("/verify-email").
			With("status", "That verification link is invalid or has expired. Request a fresh one below.")
	}

	inertia.Flash(r, "toast", "Your email address has been verified.")
	return auth.RedirectIntended("/dashboard")
}
