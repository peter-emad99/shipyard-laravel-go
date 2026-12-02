package commands

import (
	"context"
	"flag"
	"fmt"
	"strconv"

	"go.laravel.com/console"
	"go.laravel.com/date"
	"go.laravel.com/model"

	"app/models"
)

type OverdueTasks struct {
	days int
}

func (*OverdueTasks) Name() string {
	return "tasks:overdue"
}

func (*OverdueTasks) Description() string {
	return "List open tasks past their due date"
}

func (o *OverdueTasks) Flags(flags *flag.FlagSet) {
	flags.IntVar(&o.days, "days", 0, "Only include tasks overdue by at least this many days")
}

func (o *OverdueTasks) Run(ctx context.Context, c *console.Console) error {
	cutoff := date.Today(ctx).AddDays(-o.days)
	tasks, err := model.Query[models.Task]().
		With("project", "assignee").
		WhereNull("completed_at").
		WhereNotNull("due_on").
		Where("due_on", "<", cutoff).
		OrderBy("due_on").
		OrderBy("id").
		Get(ctx)
	if err != nil {
		return err
	}

	if len(tasks) == 0 {
		c.Info("No overdue tasks.")
		return nil
	}

	rows := make([][]string, 0, len(tasks))
	for _, t := range tasks {
		proj := ""
		if t.Project != nil {
			proj = t.Project.Name
		}
		assignee := "Unassigned"
		if t.Assignee != nil {
			assignee = t.Assignee.Name
		}
		due := ""
		if t.DueOn != nil {
			due = t.DueOn.String()
		}
		rows = append(rows, []string{
			strconv.FormatInt(t.ID, 10),
			proj,
			t.Title,
			string(t.Priority),
			assignee,
			due,
		})
	}

	c.Table([]string{"ID", "Project", "Task", "Priority", "Assignee", "Due"}, rows)
	c.Warn(fmt.Sprintf("%d overdue task(s).", len(tasks)))

	return console.Exit(1)
}
