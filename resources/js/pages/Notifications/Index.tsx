import { InfiniteScroll, Link, router } from '@inertiajs/react';
import { BellIcon, CheckCheckIcon, ExternalLinkIcon } from 'lucide-react';

import { LearnBadge } from '@/components/LearnBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { AppLayout } from '@/layouts/AppLayout';
import type { CursorPaginator, InboxItem } from '@/types/shipyard';

export default function NotificationsIndex({ items }: { items: CursorPaginator<InboxItem> }) {
    return (
        <AppLayout
            title="Inbox"
            actions={
                <div className="flex items-center gap-2">
                    <LearnBadge lessonId="notifications-scroll" label="Custom Channel & Scroll" />
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.post('/notifications/read', {}, { preserveScroll: true })}
                    >
                        <CheckCheckIcon data-icon="inline-start" />
                        Mark all read
                    </Button>
                </div>
            }
        >
            {items.data.length === 0 ? (
                <Empty>
                    <EmptyHeader>
                        <EmptyTitle>Your inbox is clear</EmptyTitle>
                        <EmptyDescription>
                            Task assignments, review requests, and export notices arrive here via our custom Go
                            notification channel.
                        </EmptyDescription>
                    </EmptyHeader>
                </Empty>
            ) : (
                <InfiniteScroll data="items">
                    <div className="flex flex-col gap-3">
                        {items.data.map((item) => (
                            <Card key={item.id} className={item.read_at ? 'opacity-75' : undefined}>
                                <CardHeader className="flex flex-row items-start justify-between gap-3 pb-2">
                                    <div className="flex items-start gap-2.5">
                                        <BellIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
                                        <div>
                                            <CardTitle className="text-sm">{item.title}</CardTitle>
                                            <CardDescription className="text-xs">
                                                {new Date(item.created_at).toLocaleString()}
                                            </CardDescription>
                                        </div>
                                    </div>
                                    {!item.read_at && <Badge>Unread</Badge>}
                                </CardHeader>
                                <CardContent className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                                    <p>{item.body}</p>
                                    {item.url && (
                                        <Button variant="outline" size="xs" render={<Link href={item.url} />}>
                                            Open
                                            <ExternalLinkIcon data-icon="inline-end" />
                                        </Button>
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </InfiniteScroll>
            )}
        </AppLayout>
    );
}
