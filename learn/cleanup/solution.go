//go:build solution

package cleanup

type File interface {
	Write(text string) error
	Close() error
}

func Save(file File, text string) (err error) {
	defer func() {
		if closeErr := file.Close(); err == nil {
			err = closeErr
		}
	}()
	return file.Write(text)
}
