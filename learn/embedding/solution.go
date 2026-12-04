//go:build solution

package embedding

type User struct{ Name string }

func (u User) Label() string { return u.Name }

type Member struct {
	User
	Role string
}

func (m Member) Label() string {
	return m.User.Label() + " (" + m.Role + ")"
}

func NewMember(name, role string) Member {
	return Member{User: User{Name: name}, Role: role}
}
