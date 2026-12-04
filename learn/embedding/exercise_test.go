package embedding

import (
	"reflect"
	"testing"
)

func TestMember(t *testing.T) {
	member := NewMember("Ada", "editor")
	if got := member.Label(); got != "Ada (editor)" {
		t.Errorf("Label() = %q, want %q", got, "Ada (editor)")
	}

	field, ok := reflect.TypeFor[Member]().FieldByName("User")
	if !ok || !field.Anonymous {
		t.Error("embed User by writing only its type name, without a field name")
	}
}
