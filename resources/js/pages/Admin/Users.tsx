import { router } from '@inertiajs/react';
import { ChevronLeftIcon, ChevronRightIcon, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { AppLayout } from '@/layouts/AppLayout';
import type { AdminUserRow, Paginator } from '@/types/shipyard';

interface Props {
    users: Paginator<AdminUserRow>;
    filters: { search: string };
}

export default function AdminUsers({ users, filters }: Props) {
    const [search, setSearch] = useState(filters.search);

    return (
        <AppLayout title="Admin · Users">
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    router.get('/admin/users', { search: search || undefined }, { preserveState: true, replace: true });
                }}
                className="relative max-w-sm"
            >
                <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                <Input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter by name or email..."
                    className="pl-8"
                />
            </form>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>User</TableHead>
                                <TableHead>Role</TableHead>
                                <TableHead>Verified</TableHead>
                                <TableHead className="text-right">Projects</TableHead>
                                <TableHead className="text-right">Assigned Tasks</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {users.data.map((u) => (
                                <TableRow key={u.id}>
                                    <TableCell>
                                        <p className="font-medium">{u.name}</p>
                                        <p className="text-xs text-muted-foreground">{u.email}</p>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={u.is_admin ? 'default' : 'outline'}>
                                            {u.is_admin ? 'Admin' : 'Member'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell>
                                        <Badge variant={u.email_verified_at ? 'secondary' : 'outline'}>
                                            {u.email_verified_at ? 'Verified' : 'Unverified'}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right font-mono">{u.projects_count ?? 0}</TableCell>
                                    <TableCell className="text-right font-mono">
                                        {u.assigned_tasks_count ?? 0}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                    Page {users.current_page} of {users.last_page} ({users.total} users)
                </span>
                <div className="flex gap-2">
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!users.prev_page_url}
                        onClick={() => users.prev_page_url && router.get(users.prev_page_url)}
                    >
                        <ChevronLeftIcon data-icon="inline-start" />
                        Previous
                    </Button>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={!users.next_page_url}
                        onClick={() => users.next_page_url && router.get(users.next_page_url)}
                    >
                        Next
                        <ChevronRightIcon data-icon="inline-end" />
                    </Button>
                </div>
            </div>
        </AppLayout>
    );
}
