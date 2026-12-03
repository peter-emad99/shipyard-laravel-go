package profile

import (
	"strings"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/storage"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/models"
)

type UpdateProfileForm struct {
	Name   string      `json:"name"`
	Email  string      `json:"email" transform:"lowercase"`
	Avatar *web.Upload `json:"avatar"`
}

func (f *UpdateProfileForm) Rules(r *web.Request) (validation.Rules, error) {
	user := models.CurrentUser(r)

	return validation.For(f,
		rule.Field(&f.Name, rule.Required, rule.Max(120)),
		rule.Field(&f.Email, rule.Required, rule.Email, rule.Max(255), model.Unique[models.User]().Ignore(user.ID)),
		rule.Field(&f.Avatar, rule.Image, rule.Max(2048)),
	), nil
}

type DeleteAccountForm struct {
	CurrentPassword string `json:"current_password"`
}

func (f *DeleteAccountForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.CurrentPassword, rule.Required, auth.CurrentPassword),
	)
}

func Edit(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	head.Merge(r, head.Head{Title: "Profile"})

	return inertia.Render("Profile/Edit", inertia.Props{
		"profile":       user.Summary(),
		"has_api_token": user.APIToken != nil && *user.APIToken != "",
		"must_verify":   user.EmailVerifiedAt == nil,
		"preferences":   user.Preferences.V,
	})
}

func Update(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	form, err := r.ValidateIn[UpdateProfileForm]("profile")
	if err != nil {
		return web.Fail(err)
	}

	updates := db.Values{
		"name":  form.Name,
		"email": form.Email,
	}

	emailChanged := !strings.EqualFold(user.Email, form.Email)
	if emailChanged {
		updates["email_verified_at"] = nil
	}

	oldAvatar := ""
	if user.AvatarPath != nil {
		oldAvatar = *user.AvatarPath
	}

	if form.Avatar != nil {
		stored, err := form.Avatar.Store(r, storage.Use("public"), "avatars")
		if err != nil {
			return web.Fail(err)
		}
		updates["avatar_path"] = stored
	}

	if err := model.Update(r, user, updates); err != nil {
		return web.Fail(err)
	}

	if form.Avatar != nil && oldAvatar != "" {
		_ = storage.Use("public").Delete(r, oldAvatar)
	}

	if emailChanged {
		if err := auth.SendVerificationLink(r, user); err != nil {
			return web.Fail(err)
		}
		inertia.Flash(r, "toast", "Profile updated. Please verify your new email address.")
	} else {
		inertia.Flash(r, "toast", "Profile updated.")
	}

	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)
	if _, err := r.ValidateIn[DeleteAccountForm]("delete"); err != nil {
		return web.Fail(err)
	}

	if err := auth.Logout(r); err != nil {
		return web.Fail(err)
	}

	if err := model.Delete(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.ClearHistory(r)
	return web.Redirect("/")
}
