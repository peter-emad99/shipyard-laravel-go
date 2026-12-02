package migrations

import (
	"context"

	"go.laravel.com/feature"
	"go.laravel.com/workflow"
)

func createFeaturesAndWorkflowsTables(ctx context.Context) error {
	if err := feature.CreateTable(ctx); err != nil {
		return err
	}

	return workflow.CreateTables(ctx)
}
