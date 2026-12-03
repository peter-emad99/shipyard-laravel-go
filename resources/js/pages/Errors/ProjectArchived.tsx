import { Link } from '@inertiajs/react';
import { ArchiveIcon, ArrowLeftIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/AppLayout';

export default function ProjectArchived({ message }: { message: string }) {
    return (
        <AppLayout title="Project Archived">
            <div className="mx-auto flex max-w-lg flex-col items-center py-12">
                <Card className="w-full text-center">
                    <CardHeader className="items-center">
                        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                            <ArchiveIcon className="size-6 text-muted-foreground" />
                        </div>
                        <Badge variant="outline" className="font-mono">
                            423 Locked
                        </Badge>
                        <CardTitle>This project is archived</CardTitle>
                        <CardDescription>{message}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex justify-center gap-2">
                        <Button variant="outline" render={<Link href="/projects" />}>
                            <ArrowLeftIcon data-icon="inline-start" />
                            Back to projects
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
