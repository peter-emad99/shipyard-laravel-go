package learnsource

import (
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"go.laravel.com/config"
	"go.laravel.com/web"
)

type SourceQuery struct {
	File  string `json:"file"`
	Start int    `json:"start"`
	End   int    `json:"end"`
}

var allowedPrefixes = []string{
	"actions/",
	"bootstrap/",
	"commands/",
	"database/",
	"events/",
	"features/",
	"handlers/",
	"jobs/",
	"listeners/",
	"mails/",
	"middleware/",
	"models/",
	"notifications/",
	"reports/",
	"resources/js/",
	"resources/views/",
	"routes/",
	"rules/",
	"services/",
	"support/",
	"workflows/",
}

func Show(r *web.Request) *web.Response {
	q, err := r.Query[SourceQuery]()
	if err != nil {
		return web.Fail(err)
	}

	clean := filepath.ToSlash(filepath.Clean(strings.TrimPrefix(q.File, "/")))
	if clean == "." || strings.Contains(clean, "..") || !hasAllowedPrefix(clean) {
		return web.Abort(http.StatusNotFound)
	}

	fullPath := filepath.Join(config.From(r).App.BasePath, filepath.FromSlash(clean))
	raw, err := os.ReadFile(fullPath)
	if err != nil {
		return web.Abort(http.StatusNotFound)
	}

	lines := strings.Split(string(raw), "\n")
	start := max(q.Start, 1)
	end := q.End
	if end <= 0 || end > len(lines) {
		end = min(start+35, len(lines))
	}
	if start > len(lines) {
		start = len(lines)
	}
	if end < start {
		end = start
	}

	snippet := strings.Join(lines[start-1:end], "\n")

	return web.JSON(map[string]any{
		"file":        clean,
		"start":       start,
		"end":         end,
		"total_lines": len(lines),
		"code":        snippet,
	})
}

func hasAllowedPrefix(path string) bool {
	for _, prefix := range allowedPrefixes {
		if strings.HasPrefix(path, prefix) {
			return true
		}
	}
	return false
}
