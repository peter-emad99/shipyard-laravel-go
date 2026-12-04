package cleanup

import (
	"errors"
	"testing"
)

var errWrite, errClose = errors.New("write"), errors.New("close")

type fakeFile struct {
	writeErr, closeErr error
	closed             int
}

func (f *fakeFile) Write(string) error { return f.writeErr }

func (f *fakeFile) Close() error {
	f.closed++
	return f.closeErr
}

func TestSave(t *testing.T) {
	for _, tc := range []struct {
		name string
		file fakeFile
		want error
	}{
		{"all good", fakeFile{}, nil},
		{"write fails", fakeFile{writeErr: errWrite}, errWrite},
		{"close fails", fakeFile{closeErr: errClose}, errClose},
		{"both fail", fakeFile{writeErr: errWrite, closeErr: errClose}, errWrite},
	} {
		t.Run(tc.name, func(t *testing.T) {
			if err := Save(&tc.file, "hi"); err != tc.want {
				t.Errorf("err = %v, want %v", err, tc.want)
			}
			if tc.file.closed != 1 {
				t.Errorf("closed %d times, want 1", tc.file.closed)
			}
		})
	}
}
