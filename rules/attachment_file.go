package rules

import (
	"bytes"
	"context"
	"io"
	"path/filepath"
	"strings"
	"unicode/utf8"

	"go.laravel.com/validation"
)

var allowedBinaryExts = map[string]bool{
	"png":  true,
	"jpg":  true,
	"jpeg": true,
	"gif":  true,
	"webp": true,
	"pdf":  true,
	"zip":  true,
}

var allowedTextExts = map[string]bool{
	".txt": true,
	".csv": true,
	".md":  true,
	".log": true,
}

type AttachmentFile struct{}

func (AttachmentFile) Validate(_ context.Context, field validation.Field) error {
	upload, ok := field.File()
	if !ok || upload == nil {
		return nil
	}

	if sniffed := strings.ToLower(strings.TrimPrefix(upload.Extension(), ".")); allowedBinaryExts[sniffed] {
		return nil
	}

	ext := strings.ToLower(filepath.Ext(upload.Name()))
	if allowedTextExts[ext] {
		file, err := upload.Open()
		if err != nil {
			return field.Fail("The uploaded file could not be read.")
		}
		defer file.Close()

		sample, err := io.ReadAll(io.LimitReader(file, 64*1024))
		if err != nil {
			return field.Fail("The uploaded file could not be read.")
		}

		if bytes.IndexByte(sample, 0) >= 0 || !utf8.Valid(sample) {
			return field.Fail("Text attachments must be valid UTF-8 without binary bytes.")
		}

		return nil
	}

	return field.Fail("The file must be a PNG, JPG, GIF, WebP, PDF, ZIP, TXT, CSV, MD, or LOG file.")
}
