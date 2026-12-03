import { Link } from '@inertiajs/react';
import { Clock } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';

export default function TooManyAttempts({ seconds }: { seconds: number }) {
    const [remaining, setRemaining] = useState(seconds);

    useEffect(() => {
        if (remaining <= 0) return;
        const timer = setInterval(() => {
            setRemaining((current) => Math.max(0, current - 1));
        }, 1000);
        return () => clearInterval(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    return (
        <Explain id="errors.throttle" className="mx-auto my-12 max-w-md">
            <div className="grid justify-items-center gap-4 rounded-xl border bg-card p-8 text-center shadow-sm">
                <span className="flex size-12 items-center justify-center rounded-full bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300">
                    <Clock className="size-6" />
                </span>
                <div className="grid gap-1">
                    <p className="font-mono text-xs text-muted-foreground">HTTP 429 Too Many Requests</p>
                    <h1 className="text-xl font-semibold">Slow down for a moment</h1>
                    <p className="text-sm text-muted-foreground">
                        {remaining > 0
                            ? `You’ve hit the rate limit for this action. Try again in ${remaining}s.`
                            : 'You can try that action again now.'}
                    </p>
                </div>
                <div className="flex gap-2 pt-2">
                    <Button variant="outline" onClick={() => window.history.back()}>
                        Go back
                    </Button>
                    <Button nativeButton={false} render={<Link href="/dashboard" />}>
                        Dashboard
                    </Button>
                </div>
            </div>
        </Explain>
    );
}
