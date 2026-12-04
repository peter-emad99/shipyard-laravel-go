//go:build solution

package interfaces

type Notifier interface {
	Notify(name string) error
}

func Announce(n Notifier, names []string) error {
	for _, name := range names {
		if err := n.Notify(name); err != nil {
			return err
		}
	}
	return nil
}

type Recorder struct {
	Names []string
}

func (r *Recorder) Notify(name string) error {
	r.Names = append(r.Names, name)
	return nil
}
