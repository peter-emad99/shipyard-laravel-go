package projectmembers

import (
	"fmt"

	"go.laravel.com/auth"
	"go.laravel.com/db"
	"go.laravel.com/event"
	"go.laravel.com/inertia"
	"go.laravel.com/model"
	"go.laravel.com/notification"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"

	"app/events"
	"app/models"
	"app/notifications"
	"app/support"
)

type AssignableMember struct {
	models.UserSummary
	Role      models.MemberRole `json:"role"`
	OpenTasks int               `json:"open_tasks"`
}

type InviteMemberForm struct {
	Email string `json:"email" transform:"lowercase"`
	Role  string `json:"role"`
}

func (f *InviteMemberForm) Rules() validation.Rules {
	return validation.For(f,
		rule.Field(&f.Email, rule.Required, rule.Email),
		rule.Field(&f.Role, rule.Required, rule.In(string(models.RoleEditor), string(models.RoleViewer))),
	)
}

func Index(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ViewProject(r, &project)); err != nil {
		return web.Fail(err)
	}

	members, err := model.Related[models.ProjectMember](&project, "members").
		WithCount("open_tasks").
		OrderBy("users.name").
		Get(r)
	if err != nil {
		return web.Fail(err)
	}

	out := make([]AssignableMember, 0, len(members))
	for _, m := range members {
		open := 0
		if m.OpenTasksCount != nil {
			open = *m.OpenTasksCount
		}
		out = append(out, AssignableMember{
			UserSummary: m.User.Summary(),
			Role:        m.Join.Role,
			OpenTasks:   open,
		})
	}

	return web.JSON(out)
}

func Store(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageProject(&project)); err != nil {
		return web.Fail(err)
	}

	form, err := r.ValidateIn[InviteMemberForm]("invite")
	if err != nil {
		return web.Fail(err)
	}

	invitee, err := model.Query[models.User]().WhereEq("email", form.Email).First(r)
	if err != nil {
		if db.IsNotFound(err) {
			return web.Invalid("email", "No Shipyard user exists with that email address.")
		}
		return web.Fail(err)
	}

	exists, err := project.HasMember(r, invitee.ID)
	if err != nil {
		return web.Fail(err)
	}
	if exists {
		return web.Invalid("email", "That user is already a member of this project.")
	}

	if err := model.AttachWith(r, &project, "members", map[int64]db.Values{
		invitee.ID: {"role": form.Role},
	}); err != nil {
		return web.Fail(err)
	}

	actor := models.CurrentUser(r)
	_ = models.RecordProjectActivity(r, project.ID, &actor.ID, fmt.Sprintf("added %s as %s", invitee.Name, models.MemberRole(form.Role).Label()))
	_ = notification.Send(r, notifications.InboxNotice{
		Title: fmt.Sprintf("You joined %s", project.Name),
		Body:  fmt.Sprintf("%s added you as %s.", actor.Name, models.MemberRole(form.Role).Label()),
		URL:   "/projects/" + project.Slug,
	}, &invitee)
	_ = event.Dispatch(r, events.ProjectChanged{
		ProjectID: project.ID,
		ActorID:   support.ActorID(r),
		Actor:     actor.Name,
		Summary:   fmt.Sprintf("added %s", invitee.Name),
	})

	inertia.Flash(r, "toast", fmt.Sprintf("%s added to %s.", invitee.Name, project.Name))
	return web.Back()
}

func Destroy(r *web.Request) *web.Response {
	project, err := model.FromRoute[models.Project](r, "project")
	if err != nil {
		return web.Fail(err)
	}

	if err := auth.Authorize(r, models.ManageProject(&project)); err != nil {
		return web.Fail(err)
	}

	member, err := model.FromRoute[models.User](r, "member")
	if err != nil {
		return web.Fail(err)
	}

	if member.ID == project.OwnerID {
		return web.Invalid("member", "The project owner cannot be removed.")
	}

	if _, err := model.Detach(r, &project, "members", member.ID); err != nil {
		return web.Fail(err)
	}

	actor := models.CurrentUser(r)
	_ = models.RecordProjectActivity(r, project.ID, &actor.ID, fmt.Sprintf("removed %s from the project", member.Name))
	_ = event.Dispatch(r, events.ProjectChanged{
		ProjectID: project.ID,
		ActorID:   support.ActorID(r),
		Actor:     actor.Name,
		Summary:   fmt.Sprintf("removed %s", member.Name),
	})

	inertia.Flash(r, "toast", fmt.Sprintf("%s removed from %s.", member.Name, project.Name))
	return web.Back()
}
