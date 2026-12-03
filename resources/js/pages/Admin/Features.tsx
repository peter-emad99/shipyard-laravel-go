import { router } from '@inertiajs/react';

import { LearnBadge } from '@/components/LearnBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { AppLayout } from '@/layouts/AppLayout';

interface Props {
    mine: {
        kanban_board: boolean;
        dashboard_insights: boolean;
        maintenance_banner: boolean;
    };
}

export default function AdminFeatures({ mine }: Props) {
    function toggle(feature: string, scope: 'me' | 'everyone', enabled: boolean) {
        router.put('/admin/features', { feature, scope, enabled }, { preserveScroll: true });
    }

    const flags = [
        {
            key: 'kanban_board',
            title: 'Kanban Board',
            description: 'Enables the /projects/{project}/board view (default: admins + 50% lottery).',
            scoped: true,
            active: mine.kanban_board,
        },
        {
            key: 'dashboard_insights',
            title: 'Dashboard Insights',
            description: 'Shows the deferred & rescued insights card on /dashboard (default: verified users).',
            scoped: true,
            active: mine.dashboard_insights,
        },
        {
            key: 'maintenance_banner',
            title: 'Maintenance Banner',
            description: 'Global feature.Global flag displaying a workspace-wide announcement banner.',
            scoped: false,
            active: mine.maintenance_banner,
        },
    ];

    return (
        <AppLayout
            title="Admin · Feature Flags"
            actions={<LearnBadge lessonId="admin-features" label="Feature Flags" />}
        >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-4">
                {flags.map((flag) => (
                    <Card key={flag.key}>
                        <CardHeader className="flex flex-row items-start justify-between gap-4">
                            <div>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    {flag.title}
                                    <Badge variant="outline" className="font-mono text-[11px]">
                                        {flag.key}
                                    </Badge>
                                </CardTitle>
                                <CardDescription>{flag.description}</CardDescription>
                            </div>
                            <Switch
                                checked={flag.active}
                                onCheckedChange={(checked) =>
                                    toggle(flag.key, flag.scoped ? 'me' : 'everyone', checked)
                                }
                            />
                        </CardHeader>
                        {flag.scoped && (
                            <CardContent className="flex flex-wrap gap-2 border-t border-border pt-3">
                                <Button variant="outline" size="xs" onClick={() => toggle(flag.key, 'everyone', true)}>
                                    Enable for everyone
                                </Button>
                                <Button variant="outline" size="xs" onClick={() => toggle(flag.key, 'everyone', false)}>
                                    Disable for everyone
                                </Button>
                            </CardContent>
                        )}
                    </Card>
                ))}
            </div>
        </AppLayout>
    );
}
