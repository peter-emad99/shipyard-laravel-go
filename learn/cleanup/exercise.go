//go:build !solution

package cleanup

type File interface {
	Write(text string) error
	Close() error
}

// Save writes text and always closes the file exactly once.
// It returns the write error, or the close error when only closing failed.
func Save(file File, text string) (err error) {
	return file.Write(text)
}
