package newpasswords

import (
	"go.laravel.com/auth"
	"go.laravel.com/hash"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type ResetPasswordForm struct {
	Token    string `json:"token"`
	Email    string `json:"email"`
	Password string `json:"password"`
}

func (f *ResetPasswordForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Token, rule.Required),
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Password, rule.Required, rule.Password, hash.Password, rule.Confirmed),
	)
}

func Create(r *web.Request) *web.Response {
	token := r.PathValue("token")
	email := r.URL.Query().Get("email")
	valid, _ := auth.ValidateResetToken[models.User](r, email, token)

	return inertia.Render("auth/ResetPassword", inertia.Props{
		"token": token,
		"email": email,
		"valid": valid,
	})
}

func Store(r *web.Request) *web.Response {
	form, err := r.Validate[ResetPasswordForm]()
	if err != nil {
		return web.Fail(err)
	}

	user, err := auth.ResetPassword[models.User](r, form.Email, form.Token, form.Password)
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Login(r, user, false); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Your password has been reset.")
	return web.Redirect("/dashboard")
}
