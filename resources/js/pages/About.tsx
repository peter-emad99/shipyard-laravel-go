import { Link, usePage } from '@inertiajs/react';

import { PageHeader, Panel } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Explain } from '@/learn/Explain';

export default function About() {
    const { auth } = usePage().props;

    return (
        <>
            <PageHeader
                title="About Shipyard"
                description="A real-time team task tracker built as a live guided tour of Laravel for Go and Inertia v3."
                actions={
                    <Button nativeButton={false} render={<Link href={auth.user ? '/dashboard' : '/login'} />}>
                        {auth.user ? 'Open the dashboard' : 'Log in to the demo'}
                    </Button>
                }
            />

            <Explain id="public.about" className="max-w-3xl">
                <Explain id="public.head">
                    <Panel title="What powers this app">
                        <dl className="grid gap-4 text-sm sm:grid-cols-2">
                            <div>
                                <dt className="font-medium">Backend</dt>
                                <dd className="text-muted-foreground">
                                    Laravel for Go (<code>go.laravel.com@v0.1.0</code>) with SQLite, models, policies,
                                    queues, workflows, notifications, SSE, search, and Reverb WebSockets.
                                </dd>
                            </div>
                            <div>
                                <dt className="font-medium">Frontend</dt>
                                <dd className="text-muted-foreground">
                                    Inertia v3 + React 19 + TypeScript + Tailwind CSS v4 + shadcn Base UI components,
                                    persistent layouts, optimistic updates, instant visits, and SSR.
                                </dd>
                            </div>
                            <div>
                                <dt className="font-medium">This page’s route</dt>
                                <dd className="text-muted-foreground">
                                    Registered with <code>route.Inertia(&quot;/about&quot;, &quot;About&quot;)</code>{' '}
                                    and public cache headers (<code>Cache-Control: public, max-age=300</code>).
                                </dd>
                            </div>
                            <div>
                                <dt className="font-medium">Learning mode</dt>
                                <dd className="text-muted-foreground">
                                    Toggle Learning mode in the sidebar to highlight how each section is built and read
                                    the running app’s real Go and React source code.
                                </dd>
                            </div>
                        </dl>
                    </Panel>
                </Explain>
            </Explain>
        </>
    );
}
