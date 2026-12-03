import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { AppLayout } from '@/layouts/AppLayout';
import { LANGUAGE_TOPICS } from '@/learn/language';

export default function LanguageIndex() {
    return (
        <AppLayout title="Go for Laravel Developers">
            <p className="max-w-3xl text-sm text-muted-foreground">
                New to Go from PHP? These seven patterns cover 95% of what you read and write in a Laravel for Go
                application.
            </p>

            <div className="grid gap-5 lg:grid-cols-2">
                {LANGUAGE_TOPICS.map((topic) => (
                    <Card key={topic.id} className="flex flex-col">
                        <CardHeader>
                            <Badge variant="secondary" className="w-fit">
                                {topic.tag}
                            </Badge>
                            <CardTitle className="text-base">{topic.title}</CardTitle>
                            <CardDescription>{topic.explanation}</CardDescription>
                        </CardHeader>
                        <CardContent className="flex flex-1 flex-col justify-between gap-3">
                            <pre className="overflow-x-auto rounded-lg border border-border bg-muted/40 p-3 font-mono text-xs leading-relaxed">
                                {topic.code}
                            </pre>
                            <p className="rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                                <strong className="text-foreground">Tip:</strong> {topic.tip}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>
        </AppLayout>
    );
}
