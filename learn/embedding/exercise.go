//go:build !solution

package embedding

type User struct{ Name string }

func (u User) Label() string { return u.Name }

// Member is a User with a Role. Embed User so member.Name works.
type Member struct {
	User User
	Role string
}

// Label returns text such as "Ada (editor)". Reuse User's Label.
func (m Member) Label() string {
	return ""
}

// NewMember builds a member from a name and a role.
func NewMember(name, role string) Member {
	return Member{}
}
