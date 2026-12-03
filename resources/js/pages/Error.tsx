import { Link } from '@inertiajs/react';
import { ArrowLeftIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

export default function Error({ error }: Props) {
    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
            <Card className="w-full max-w-md text-center">
                <CardHeader>
                    <p className="font-mono text-4xl font-semibold text-muted-foreground">{error.status}</p>
                    <CardTitle>{error.message || 'Something went wrong'}</CardTitle>
                    <CardDescription>
                        The page you requested could not be completed. Check the address or return to Shipyard.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" render={<Link href="/" />}>
                        <ArrowLeftIcon data-icon="inline-start" />
                        Back to home
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
