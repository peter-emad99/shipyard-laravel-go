package design

import (
	"fmt"
	"time"
)

type Server struct {
	addr    string
	timeout time.Duration
}

type Option func(*Server)

func WithTimeout(d time.Duration) Option {
	return func(s *Server) { s.timeout = d }
}

func NewServer(addr string, opts ...Option) *Server {
	s := &Server{addr: addr, timeout: 30 * time.Second}
	for _, opt := range opts {
		opt(s)
	}
	return s
}

func Example_predict() {
	a := NewServer(":8080")
	b := NewServer(":9090", WithTimeout(5*time.Second))
	fmt.Println(a.addr, a.timeout)
	fmt.Println(b.addr, b.timeout)
	// Output:
	// :8080 30s
	// :9090 5s
}
