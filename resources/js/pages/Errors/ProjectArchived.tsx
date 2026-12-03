import { Link } from '@inertiajs/react';
import { Archive } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';

export default function ProjectArchived({ message }: { message: string }) {
    return (
        <Explain id="errors.archived" className="mx-auto my-12 max-w-md">
            <div className="grid justify-items-center gap-4 rounded-xl border bg-card p-8 text-center shadow-sm">
                <span className="flex size-12 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                    <Archive className="size-6" />
                </span>
                <div className="grid gap-1">
                    <p className="font-mono text-xs text-muted-foreground">HTTP 423 Locked</p>
                    <h1 className="text-xl font-semibold">This project is archived</h1>
                    <p className="text-sm text-muted-foreground">{message}</p>
                </div>
                <div className="flex flex-wrap justify-center gap-2 pt-2">
                    <Button nativeButton={false} render={<Link href="/projects?archived=true" />}>
                        View archived projects
                    </Button>
                    <Button variant="outline" nativeButton={false} render={<Link href="/projects" />}>
                        Active projects
                    </Button>
                </div>
            </div>
        </Explain>
    );
}
