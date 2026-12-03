package workflows

import (
	"context"
	"fmt"

	"go.laravel.com/workflow"

	"app/models"
)

var All = []any{
	OnboardUser{},
	ReviewTask{},
}

func StartOnboarding(ctx context.Context, userID int64) error {
	_, err := workflow.StartOnce(ctx, fmt.Sprintf("onboarding.%d", userID), OnboardUser{UserID: userID})
	return err
}

func StartTaskReview(ctx context.Context, task *models.Task) error {
	_, err := workflow.ClaimToken(ReviewDecisionToken(task.ID)).
		StartOnce(ctx, fmt.Sprintf("tasks.%d.review", task.ID), ReviewTask{TaskID: task.ID})
	return err
}

func CancelTaskReview(ctx context.Context, taskID int64, reason string) error {
	if info, ok, err := workflow.WaitingFor(ctx, ReviewDecisionToken(taskID)); err != nil {
		return err
	} else if ok {
		_, err = workflow.Cancel(ctx, info.ID, reason)
		return err
	}

	if info, ok, err := workflow.WaitingFor(ctx, ReviewChecksToken(taskID)); err != nil {
		return err
	} else if ok {
		_, err = workflow.Cancel(ctx, info.ID, reason)
		return err
	}

	return nil
}
