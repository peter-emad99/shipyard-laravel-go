package support

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"fmt"

	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/str"
	"go.laravel.com/web"

	"app/models"
)

func HashAPIToken(plain string) string {
	sum := sha256.Sum256([]byte(plain))
	return hex.EncodeToString(sum[:])
}

func IssueAPIToken(ctx context.Context, user *models.User) (string, error) {
	plain := "shp_" + str.Random(40)
	hashed := HashAPIToken(plain)

	if err := model.Update(ctx, user, db.Values{"api_token": hashed}); err != nil {
		return "", fmt.Errorf("storing api token for user %d: %w", user.ID, err)
	}

	return plain, nil
}

func RevokeAPIToken(ctx context.Context, user *models.User) error {
	if _, err := model.Query[models.User]().WhereEq("id", user.ID).Update(ctx, db.Values{"api_token": nil}); err != nil {
		return err
	}
	user.APIToken = nil
	return nil
}

func AuthenticateBearer(r *web.Request) (*models.User, error) {
	token := r.BearerToken()
	if token == "" {
		return nil, nil
	}

	hashed := HashAPIToken(token)
	user, err := model.Query[models.User]().
		WhereEq("api_token", hashed).
		First(r)
	if err != nil {
		if db.IsNotFound(err) {
			return nil, nil
		}
		return nil, err
	}

	return &user, nil
}
