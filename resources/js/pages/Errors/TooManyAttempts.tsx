import { Link } from '@inertiajs/react';
import { ClockIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function TooManyAttempts({ seconds }: { seconds: number }) {
    const [remaining, setRemaining] = useState(seconds);

    useEffect(() => {
        if (remaining <= 0) return;
        const timer = setInterval(() => {
            setRemaining((s) => Math.max(0, s - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [remaining]);

    return (
        <div className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
            <Card className="w-full max-w-md text-center">
                <CardHeader className="items-center">
                    <div className="flex size-12 items-center justify-center rounded-full bg-muted">
                        <ClockIcon className="size-6 text-muted-foreground" />
                    </div>
                    <Badge variant="outline" className="font-mono">
                        429 Too Many Requests
                    </Badge>
                    <CardTitle>Slow down a moment</CardTitle>
                    <CardDescription>
                        {remaining > 0
                            ? `Rate limit reached. Try again in ${remaining} second${remaining === 1 ? '' : 's'}.`
                            : 'You can try your request again now.'}
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Button variant="outline" render={<Link href="/dashboard" />}>
                        Return to workspace
                    </Button>
                </CardContent>
            </Card>
        </div>
    );
}
