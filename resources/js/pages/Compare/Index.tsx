import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/AppLayout';
import { COMPARE_SECTIONS } from '@/learn/compare';

export default function CompareIndex() {
    return (
        <AppLayout title="Laravel PHP vs Laravel for Go">
            <p className="max-w-3xl text-sm text-muted-foreground">
                Every snippet on the right comes from Shipyard&apos;s real Go codebase running on{' '}
                <code className="font-mono">go.laravel.com@v0.1.0</code>. Compare familiar PHP Laravel concepts with
                their strongly-typed, explicit Go counterparts.
            </p>

            <div className="flex flex-col gap-6">
                {COMPARE_SECTIONS.map((section) => (
                    <Card key={section.id}>
                        <CardHeader>
                            <CardTitle>{section.title}</CardTitle>
                            <CardDescription>{section.subtitle}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-col gap-4">
                            <div className="grid gap-4 lg:grid-cols-2">
                                <div className="flex flex-col gap-2">
                                    <Badge variant="outline" className="w-fit font-mono">
                                        Laravel PHP
                                    </Badge>
                                    <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                                        {section.php}
                                    </pre>
                                </div>
                                <div className="flex flex-col gap-2">
                                    <Badge className="w-fit font-mono">Laravel for Go</Badge>
                                    <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                                        {section.go}
                                    </pre>
                                </div>
                            </div>
                            <p className="rounded-md bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                                <strong className="text-foreground">Key difference:</strong> {section.takeaway}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </AppLayout>
    );
}
