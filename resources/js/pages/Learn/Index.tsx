import { Code2Icon, SearchIcon } from 'lucide-react';
import { useState } from 'react';

import { SourceSnippetViewer } from '@/components/LearnBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AppLayout } from '@/layouts/AppLayout';
import { FEATURE_MATRIX, type FeatureRow } from '@/learn/matrix';

export default function LearnIndex() {
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const [selected, setSelected] = useState<FeatureRow | null>(null);

    const categories = ['all', ...Array.from(new Set(FEATURE_MATRIX.map((r) => r.category)))];

    const filtered = FEATURE_MATRIX.filter((row) => {
        if (category !== 'all' && row.category !== category) return false;
        if (!search.trim()) return true;
        return `${row.feature} ${row.api} ${row.where} ${row.category} ${row.note ?? ''}`
            .toLowerCase()
            .includes(search.trim().toLowerCase());
    });

    const usedCount = FEATURE_MATRIX.filter((r) => r.status === 'used').length;
    const adaptedCount = FEATURE_MATRIX.filter((r) => r.status === 'adapted').length;
    const omittedCount = FEATURE_MATRIX.filter((r) => r.status === 'omitted').length;

    return (
        <AppLayout title="Learning Hub · go.laravel.com@v0.1.0">
            <div className="grid gap-4 sm:grid-cols-3">
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription>Used directly</CardDescription>
                        <CardTitle className="text-2xl">{usedCount}</CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription>Adapted idiomatically for SQLite / v0.1</CardDescription>
                        <CardTitle className="text-2xl">{adaptedCount}</CardTitle>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardDescription>Explicitly left out</CardDescription>
                        <CardTitle className="text-2xl">{omittedCount}</CardTitle>
                    </CardHeader>
                </Card>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <Tabs value={category} onValueChange={setCategory}>
                    <TabsList className="flex flex-wrap">
                        {categories.map((cat) => (
                            <TabsTrigger key={cat} value={cat} className="capitalize">
                                {cat === 'all' ? 'All areas' : cat}
                            </TabsTrigger>
                        ))}
                    </TabsList>
                </Tabs>

                <div className="relative w-full sm:w-64">
                    <SearchIcon className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search APIs or features..."
                        className="pl-8"
                    />
                </div>
            </div>

            <Card>
                <CardContent className="p-0">
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Feature</TableHead>
                                <TableHead>Laravel for Go API</TableHead>
                                <TableHead>Where in Shipyard</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead className="text-right">Source</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {filtered.map((row) => (
                                <TableRow key={`${row.category}-${row.feature}`}>
                                    <TableCell>
                                        <p className="font-medium">{row.feature}</p>
                                        {row.note && <p className="text-xs text-muted-foreground">{row.note}</p>}
                                    </TableCell>
                                    <TableCell className="font-mono text-xs">{row.api}</TableCell>
                                    <TableCell className="text-xs text-muted-foreground">{row.where}</TableCell>
                                    <TableCell>
                                        <Badge
                                            variant={
                                                row.status === 'used'
                                                    ? 'default'
                                                    : row.status === 'adapted'
                                                      ? 'secondary'
                                                      : 'outline'
                                            }
                                            className="capitalize"
                                        >
                                            {row.status}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {row.file ? (
                                            <Button variant="ghost" size="xs" onClick={() => setSelected(row)}>
                                                <Code2Icon data-icon="inline-start" />
                                                Inspect
                                            </Button>
                                        ) : (
                                            <span className="text-xs text-muted-foreground">—</span>
                                        )}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Sheet open={selected !== null} onOpenChange={(open) => !open && setSelected(null)}>
                <SheetContent side="right" className="w-full sm:max-w-xl">
                    {selected && (
                        <>
                            <SheetHeader>
                                <Badge variant="secondary" className="w-fit">
                                    {selected.category}
                                </Badge>
                                <SheetTitle>{selected.feature}</SheetTitle>
                                <SheetDescription>{selected.where}</SheetDescription>
                            </SheetHeader>
                            <div className="px-4 pb-6">
                                {selected.file && (
                                    <SourceSnippetViewer
                                        codeRef={{
                                            file: selected.file,
                                            start: selected.start ?? 1,
                                            end: selected.end ?? 40,
                                            label: selected.api,
                                        }}
                                    />
                                )}
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}
