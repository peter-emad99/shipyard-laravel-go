//go:build !solution

package interfaces

// Notifier is all Announce needs to know about the thing it is given.
type Notifier interface {
	Notify(name string) error
}

// Announce notifies each name in order and stops at the first error.
func Announce(n Notifier, names []string) error {
	return nil
}

// Recorder remembers who was notified. Make *Recorder satisfy Notifier.
type Recorder struct {
	Names []string
}

func (r *Recorder) Notify(name string) error {
	return nil
}
