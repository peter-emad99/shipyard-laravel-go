import { Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';

export default function ErrorPage({ error }: { error: { status: number; message: string } }) {
    return (
        <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-6 text-center">
            <div className="flex items-center gap-4">
                <span className="font-mono text-4xl font-semibold tracking-tight">{error.status}</span>
                <span className="h-8 w-px bg-border" />
                <p className="text-sm text-muted-foreground">{error.message}</p>
            </div>
            <div className="flex gap-2">
                <Button variant="outline" nativeButton={false} render={<Link href="/dashboard" />}>
                    Dashboard
                </Button>
                <Button variant="ghost" nativeButton={false} render={<Link href="/" />}>
                    Home
                </Button>
            </div>
        </div>
    );
}
