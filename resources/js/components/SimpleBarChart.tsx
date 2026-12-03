export interface BarPoint {
    label: string;
    value: number;
    secondary?: number;
}

export function SimpleBarChart({
    data,
    height = 160,
    primaryLabel = 'Count',
    secondaryLabel,
}: {
    data: BarPoint[];
    height?: number;
    primaryLabel?: string;
    secondaryLabel?: string;
}) {
    if (data.length === 0) {
        return <p className="py-8 text-center text-xs text-muted-foreground">No data recorded yet.</p>;
    }

    const maxVal = Math.max(1, ...data.map((d) => Math.max(d.value, d.secondary ?? 0)));

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-end gap-1.5" style={{ height }}>
                {data.map((item) => {
                    const primaryPct = Math.round((item.value / maxVal) * 100);
                    const secondaryPct =
                        item.secondary !== undefined ? Math.round((item.secondary / maxVal) * 100) : null;

                    return (
                        <div
                            key={item.label}
                            className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                            title={`${item.label}: ${primaryLabel} ${item.value}${
                                secondaryLabel && item.secondary !== undefined
                                    ? ` · ${secondaryLabel} ${item.secondary}`
                                    : ''
                            }`}
                        >
                            <div className="flex h-full w-full items-end justify-center gap-0.5">
                                <div
                                    className="w-full max-w-5 rounded-t-sm bg-primary/85 transition-all group-hover:bg-primary"
                                    style={{ height: `${Math.max(primaryPct, item.value > 0 ? 6 : 2)}%` }}
                                />
                                {secondaryPct !== null && (
                                    <div
                                        className="w-full max-w-5 rounded-t-sm bg-muted-foreground/35 transition-all group-hover:bg-muted-foreground/55"
                                        style={{
                                            height: `${Math.max(secondaryPct, (item.secondary ?? 0) > 0 ? 6 : 2)}%`,
                                        }}
                                    />
                                )}
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                <span>{data[0]?.label}</span>
                {data.length > 2 && <span>{data[Math.floor(data.length / 2)]?.label}</span>}
                <span>{data[data.length - 1]?.label}</span>
            </div>
        </div>
    );
}
