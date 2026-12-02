package apitokens

import (
	"go.laravel.com/inertia"
	"go.laravel.com/web"

	"app/models"
	"app/support"
)

func Store(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	plain, err := support.IssueAPIToken(r, user)
	if err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "api_token", plain)
	inertia.Flash(r, "toast", "New API token generated. Copy it now — it won't be shown again.")
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	user := models.CurrentUser(r)

	if err := support.RevokeAPIToken(r, user); err != nil {
		return web.Fail(err)
	}

	inertia.Flash(r, "toast", "API token revoked.")
	return web.Back()
}
