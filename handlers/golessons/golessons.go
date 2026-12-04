package golessons

import (
	"net/http"

	"go.laravel.com/head"
	"go.laravel.com/inertia"
	"go.laravel.com/web"
)

var titles = map[string]string{
	"syntax":      "Read any line",
	"packages":    "Packages and exported names",
	"modules":     "Modules, imports and the go tool",
	"variables":   "Variables, scope and zero values",
	"functions":   "Functions and multiple results",
	"control":     "If, for and switch",
	"running":     "From source to a running server",
	"scheduler":   "Goroutines and the scheduler",
	"memory":      "Stack, heap and the garbage collector",
	"structs":     "Structs",
	"slices":      "Slices and backing arrays",
	"maps":        "Maps",
	"runes":       "Strings, bytes and runes",
	"pointers":    "Pointers",
	"copying":     "What is copied and what is shared",
	"methods":     "Methods and receivers",
	"embedding":   "Embedding instead of inheritance",
	"interfaces":  "Interfaces",
	"namedtypes":  "Named types and type switches",
	"errs":        "Errors are values",
	"wrapping":    "Wrapping and inspecting errors",
	"cleanup":     "Cleanup with defer",
	"panics":      "Panic and recover",
	"generics":    "Generics",
	"iterators":   "Iterators: range over functions",
	"closures":    "Closures and middleware",
	"contexts":    "Context",
	"tabletests":  "Testing with tables",
	"goroutines":  "Goroutines",
	"channels":    "Channels",
	"selects":     "Select and timeouts",
	"mutexes":     "Mutexes and data races",
	"workers":     "Bounded workers and backpressure",
	"idioms":      "What idiomatic Go means",
	"design":      "Programs without classes",
	"readingcode": "Reading an unfamiliar Go codebase",
}

func Show(r *web.Request) *web.Response {
	lesson := r.PathValue("lesson")
	title, ok := titles[lesson]
	if !ok {
		return web.Abort(http.StatusNotFound)
	}

	head.Merge(r, head.Head{Title: title})

	return inertia.Render("Language/Show", inertia.Props{"lesson": lesson})
}
