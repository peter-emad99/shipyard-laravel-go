import { Link, usePage } from '@inertiajs/react';
import { AnchorIcon } from 'lucide-react';
import type { ReactNode } from 'react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { SharedProps } from '@/types/shipyard';

export function AuthLayout({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: ReactNode;
}) {
    const page = usePage<SharedProps>();
    const flashStatus = typeof page.flash.status === 'string' ? page.flash.status : page.props.status;

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-muted/30 px-4 py-10">
            <div className="flex w-full max-w-md flex-col gap-6">
                <Link href="/" className="mx-auto flex items-center gap-2 text-lg font-semibold tracking-tight">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                        <AnchorIcon className="size-4" />
                    </span>
                    <span>Shipyard</span>
                </Link>

                {flashStatus && (
                    <Alert>
                        <AlertDescription>{flashStatus}</AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>{title}</CardTitle>
                        {description && <CardDescription>{description}</CardDescription>}
                    </CardHeader>
                    <CardContent>{children}</CardContent>
                </Card>

                <p className="text-center text-xs text-muted-foreground">
                    Built with Laravel for Go + Inertia v3 + Base UI
                </p>
            </div>
        </div>
    );
}
