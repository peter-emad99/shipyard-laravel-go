package interfaces

import (
	"errors"
	"slices"
	"testing"
)

var errDown = errors.New("mail server is down")

type failing struct{ calls int }

func (f *failing) Notify(string) error {
	f.calls++
	return errDown
}

func TestAnnounceRecords(t *testing.T) {
	recorder := &Recorder{}
	if err := Announce(recorder, []string{"Ada", "Bob"}); err != nil {
		t.Fatal(err)
	}
	if !slices.Equal(recorder.Names, []string{"Ada", "Bob"}) {
		t.Errorf("recorded %v, want [Ada Bob]", recorder.Names)
	}
}

func TestAnnounceStopsAtFirstError(t *testing.T) {
	notifier := &failing{}
	if err := Announce(notifier, []string{"Ada", "Bob"}); !errors.Is(err, errDown) {
		t.Errorf("err = %v, want %v", err, errDown)
	}
	if notifier.calls != 1 {
		t.Errorf("called %d times, want 1", notifier.calls)
	}
}
