import { usePage } from '@inertiajs/react';
import { useId } from 'react';

import { Field } from '@/components/Field';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { colorDot, colorHex, projectColors } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ProjectColor } from '@/types/shipyard';

interface ProjectData {
    name: string;
    description: string;
    color: ProjectColor;
}

export function ProjectFields({
    data,
    errors,
    onChange,
}: {
    data: ProjectData;
    errors: Partial<Record<keyof ProjectData, string>>;
    onChange: (changes: Partial<ProjectData>) => void;
}) {
    const id = useId();
    // The validation rule's list, shared once per session; the local list covers guests.
    const colors = usePage().props.project_colors ?? projectColors;

    return (
        <>
            <Field label="Name" error={errors.name}>
                <Input
                    value={data.name}
                    maxLength={120}
                    autoFocus
                    required
                    onChange={(event) => onChange({ name: event.target.value })}
                />
            </Field>
            <Field label="Description" error={errors.description}>
                <Textarea
                    value={data.description}
                    maxLength={1000}
                    onChange={(event) => onChange({ description: event.target.value })}
                />
            </Field>
            <div className="grid gap-2">
                <Label id={id}>Color</Label>
                <RadioGroup
                    value={data.color}
                    onValueChange={(color) => onChange({ color: color as ProjectColor })}
                    aria-labelledby={id}
                    className="flex gap-2"
                >
                    {colors.map((color) => (
                        <RadioGroupItem
                            key={color}
                            value={color}
                            aria-label={color}
                            style={{ backgroundColor: colorHex[color] }}
                            className={cn(
                                'size-7 border-0 ring-offset-2 ring-offset-background data-checked:border-transparent data-checked:ring-2 data-checked:ring-foreground [&_[data-slot=radio-group-indicator]>span]:bg-white',
                                colorDot[color],
                            )}
                        />
                    ))}
                </RadioGroup>
                {errors.color && <span className="text-xs text-destructive">{errors.color}</span>}
            </div>
        </>
    );
}
