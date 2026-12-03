import { Form, Link, router } from '@inertiajs/react';
import { ArrowLeftIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { ProjectDot } from '@/components/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { AppLayout } from '@/layouts/AppLayout';
import type { Project } from '@/types/shipyard';

interface Props {
    project: Project;
    has_secret: boolean;
    colors: string[];
}

export default function ProjectEdit({ project, has_secret, colors }: Props) {
    const [color, setColor] = useState(project.color);

    return (
        <AppLayout
            title={`Settings · ${project.name}`}
            actions={
                <Button variant="outline" size="sm" render={<Link href={`/projects/${project.slug}`} />}>
                    <ArrowLeftIcon data-icon="inline-start" />
                    Back to project
                </Button>
            }
        >
            <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
                <Card>
                    <CardHeader>
                        <CardTitle>Project Details &amp; Webhooks</CardTitle>
                        <CardDescription>
                            Webhook secrets are encrypted at rest with{' '}
                            <code className="font-mono">crypt.Encrypted[string]</code>.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form action={`/projects/${project.slug}`} method="put" disableWhileProcessing>
                            {({ errors, processing }) => (
                                <div className="flex flex-col gap-5">
                                    <input type="hidden" name="color" value={color} />
                                    <FieldGroup>
                                        <Field data-invalid={Boolean(errors.name)}>
                                            <FieldLabel htmlFor="name">Name</FieldLabel>
                                            <Input
                                                id="name"
                                                name="name"
                                                defaultValue={project.name}
                                                required
                                                aria-invalid={Boolean(errors.name)}
                                            />
                                            {errors.name && <FieldError>{errors.name}</FieldError>}
                                        </Field>

                                        <Field data-invalid={Boolean(errors.description)}>
                                            <FieldLabel htmlFor="description">Description</FieldLabel>
                                            <Textarea
                                                id="description"
                                                name="description"
                                                defaultValue={project.description ?? ''}
                                                rows={3}
                                            />
                                            {errors.description && <FieldError>{errors.description}</FieldError>}
                                        </Field>

                                        <Field>
                                            <FieldLabel>Accent color</FieldLabel>
                                            <ToggleGroup
                                                value={[color]}
                                                onValueChange={(vals) => vals[0] && setColor(vals[0])}
                                                variant="outline"
                                                size="sm"
                                                className="flex flex-wrap gap-1.5"
                                            >
                                                {colors.map((c) => (
                                                    <ToggleGroupItem key={c} value={c} className="gap-1.5 capitalize">
                                                        <ProjectDot color={c} />
                                                        {c}
                                                    </ToggleGroupItem>
                                                ))}
                                            </ToggleGroup>
                                        </Field>

                                        <Field data-invalid={Boolean(errors.webhook_url)}>
                                            <FieldLabel htmlFor="webhook_url">Webhook URL (HTTPS)</FieldLabel>
                                            <Input
                                                id="webhook_url"
                                                name="webhook_url"
                                                type="url"
                                                defaultValue={project.webhook_url ?? ''}
                                                placeholder="https://hooks.example.com/shipyard"
                                                aria-invalid={Boolean(errors.webhook_url)}
                                            />
                                            <FieldDescription>
                                                Receives HMAC-SHA256 signed{' '}
                                                <code className="font-mono">task.completed</code> and{' '}
                                                <code className="font-mono">review.checks</code> events.
                                            </FieldDescription>
                                            {errors.webhook_url && <FieldError>{errors.webhook_url}</FieldError>}
                                        </Field>

                                        <Field data-invalid={Boolean(errors.webhook_secret)}>
                                            <div className="flex items-center gap-2">
                                                <FieldLabel htmlFor="webhook_secret">Webhook Secret</FieldLabel>
                                                {has_secret && <Badge variant="secondary">Configured</Badge>}
                                            </div>
                                            <Input
                                                id="webhook_secret"
                                                name="webhook_secret"
                                                type="password"
                                                placeholder={
                                                    has_secret
                                                        ? 'Leave blank to keep existing secret'
                                                        : 'Min 16 characters'
                                                }
                                                aria-invalid={Boolean(errors.webhook_secret)}
                                            />
                                            {errors.webhook_secret && <FieldError>{errors.webhook_secret}</FieldError>}
                                        </Field>

                                        <Field orientation="horizontal">
                                            <Checkbox
                                                id="wait_for_checks"
                                                name="wait_for_checks"
                                                value="true"
                                                defaultChecked={project.wait_for_checks}
                                            />
                                            <FieldLabel htmlFor="wait_for_checks" className="font-normal">
                                                Wait for external webhook checks during ReviewTask workflow
                                            </FieldLabel>
                                        </Field>
                                    </FieldGroup>

                                    <div className="flex justify-end">
                                        <Button type="submit" disabled={processing}>
                                            {processing && <Spinner data-icon="inline-start" />}
                                            Save changes
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </Form>
                    </CardContent>
                </Card>

                <Card className="border-destructive/40">
                    <CardHeader>
                        <CardTitle className="text-destructive">Danger Zone</CardTitle>
                        <CardDescription>
                            Permanently delete this project and all of its tasks, comments, checklists, and attachments.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                                if (window.confirm(`Delete project "${project.name}" permanently?`)) {
                                    router.delete(`/projects/${project.slug}`);
                                }
                            }}
                        >
                            <Trash2Icon data-icon="inline-start" />
                            Delete project
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
