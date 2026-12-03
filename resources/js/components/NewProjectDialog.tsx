import { Form, useFormContext } from '@inertiajs/react';
import { PlusIcon } from 'lucide-react';
import { useState } from 'react';

import { ProjectDot } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const COLORS = ['indigo', 'emerald', 'amber', 'rose', 'sky', 'violet'];

function SubmitProjectButton() {
    const form = useFormContext();
    return (
        <Button type="submit" disabled={form?.processing}>
            {form?.processing && <Spinner data-icon="inline-start" />}
            Create project
        </Button>
    );
}

export function NewProjectDialog({ triggerLabel = 'New project' }: { triggerLabel?: string }) {
    const [open, setOpen] = useState(false);
    const [color, setColor] = useState('indigo');

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button size="sm" />}>
                <PlusIcon data-icon="inline-start" />
                {triggerLabel}
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>New project</DialogTitle>
                    <DialogDescription>
                        Create a workspace for tasks, checklists, real-time comments, and automated exports.
                    </DialogDescription>
                </DialogHeader>

                <Form
                    action="/projects"
                    method="post"
                    disableWhileProcessing
                    invalidateCacheTags={['projects']}
                    onSuccess={() => {
                        setOpen(false);
                    }}
                >
                    {({ errors }) => (
                        <div className="flex flex-col gap-4">
                            <input type="hidden" name="color" value={color} />
                            <FieldGroup>
                                <Field data-invalid={Boolean(errors.name)}>
                                    <FieldLabel htmlFor="project-name">Name</FieldLabel>
                                    <Input
                                        id="project-name"
                                        name="name"
                                        placeholder="e.g. Q4 Platform Launch"
                                        required
                                        aria-invalid={Boolean(errors.name)}
                                    />
                                    {errors.name && <FieldError>{errors.name}</FieldError>}
                                </Field>

                                <Field data-invalid={Boolean(errors.description)}>
                                    <FieldLabel htmlFor="project-description">Description</FieldLabel>
                                    <Textarea
                                        id="project-description"
                                        name="description"
                                        placeholder="What is this project shipping?"
                                        rows={3}
                                        aria-invalid={Boolean(errors.description)}
                                    />
                                    {errors.description && <FieldError>{errors.description}</FieldError>}
                                </Field>

                                <Field>
                                    <FieldLabel>Accent color</FieldLabel>
                                    <ToggleGroup
                                        value={[color]}
                                        onValueChange={(vals) => {
                                            if (vals[0]) setColor(vals[0]);
                                        }}
                                        variant="outline"
                                        size="sm"
                                        className="flex flex-wrap gap-1.5"
                                    >
                                        {COLORS.map((c) => (
                                            <ToggleGroupItem key={c} value={c} className="gap-1.5 capitalize">
                                                <ProjectDot color={c} />
                                                {c}
                                            </ToggleGroupItem>
                                        ))}
                                    </ToggleGroup>
                                </Field>
                            </FieldGroup>

                            <DialogFooter>
                                <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                                    Cancel
                                </Button>
                                <SubmitProjectButton />
                            </DialogFooter>
                        </div>
                    )}
                </Form>
            </DialogContent>
        </Dialog>
    );
}
