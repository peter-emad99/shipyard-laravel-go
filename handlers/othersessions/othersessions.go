package othersessions

import (
	"go.laravel.com/auth"
	"go.laravel.com/inertia"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

type LogoutOthersForm struct {
	Password string `json:"password"`
}

func (f *LogoutOthersForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Password, rule.Required, auth.CurrentPassword),
	)
}

func Destroy(r *web.Request) *web.Response {
	form, err := r.ValidateIn[LogoutOthersForm]("sessions")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.UpdatePassword(r, form.Password); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "Logged out on all other devices.")
	return web.Back()
}
