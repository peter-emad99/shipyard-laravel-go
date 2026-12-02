package notifications

import (
	"context"

	"go.laravel.com/event"
	"go.laravel.com/model"
	"go.laravel.com/notification"

	"app/events"
	"app/models"
)

type InboxNotifiable interface {
	InboxUserID() int64
}

type InboxMessage struct {
	Title string
	Body  string
	URL   string
}

var InboxChannel = notification.NewChannel("inbox", InboxNotifiable.InboxUserID, sendInbox)

func sendInbox(ctx context.Context, userID int64, msg InboxMessage) error {
	var u *string
	if msg.URL != "" {
		v := msg.URL
		u = &v
	}

	item := models.InboxItem{
		UserID: userID,
		Title:  msg.Title,
		Body:   msg.Body,
		URL:    u,
	}
	if err := model.Create(ctx, &item); err != nil {
		return err
	}

	return event.Dispatch(ctx, events.InboxUpdated{UserID: userID})
}
