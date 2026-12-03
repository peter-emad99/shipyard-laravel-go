import { Link } from '@inertiajs/react';
import { ArrowRightIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/AppLayout';

export default function About() {
    return (
        <AppLayout title="About Shipyard">
            <div className="mx-auto flex max-w-3xl flex-col gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>What is Shipyard?</CardTitle>
                        <CardDescription>
                            A full-stack team task tracker and interactive tour of Laravel for Go + Inertia v3.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4 text-sm leading-relaxed text-muted-foreground">
                        <p>
                            Shipyard demonstrates how idiomatic Laravel for Go (
                            <code className="font-mono">go.laravel.com@v0.1.0</code>) pairs with Inertia v3, React 19,
                            Tailwind CSS v4, and shadcn/ui on Base UI to build a responsive, real-time application
                            without maintaining a separate REST client layer.
                        </p>
                        <p>
                            This page itself is registered directly via{' '}
                            <code className="font-mono">route.Inertia(&quot;/about&quot;, &quot;About&quot;)</code> and
                            wrapped with{' '}
                            <code className="font-mono">
                                middleware.CacheHeaders&#123;Public: true, MaxAge: 5 * time.Minute&#125;
                            </code>
                            .
                        </p>
                        <div className="flex flex-wrap gap-2 pt-2">
                            <Button size="sm" render={<Link href="/learn" />}>
                                Browse Feature Matrix
                                <ArrowRightIcon data-icon="inline-end" />
                            </Button>
                            <Button variant="outline" size="sm" render={<Link href="/compare" />}>
                                Compare PHP vs Go
                            </Button>
                            <Button variant="outline" size="sm" render={<Link href="/language" />}>
                                Go Basics for Laravel Devs
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
