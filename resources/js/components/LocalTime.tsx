import { WhenMounted } from '@inertiajs/react';

const formats = {
    date: { month: 'short', day: 'numeric' },
    datetime: { dateStyle: 'medium', timeStyle: 'short' },
} satisfies Record<string, Intl.DateTimeFormatOptions>;

export function LocalTime({ value, format = 'datetime' }: { value: string; format?: keyof typeof formats }) {
    const date = new Date(value);
    const utc = date.toLocaleString('en-US', { ...formats[format], timeZone: 'UTC' });

    return (
        <time dateTime={value}>
            <WhenMounted fallback={format === 'date' ? utc : `${utc} UTC`}>
                {() => date.toLocaleString(undefined, formats[format])}
            </WhenMounted>
        </time>
    );
}
