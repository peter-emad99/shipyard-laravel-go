import { progress as topBar, router } from '@inertiajs/react';
import { Download } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface ProgressEvent {
    state: 'writing' | 'emailing' | 'done' | 'failed';
    percent?: number;
    error?: string;
}

export function ExportMenu({ base }: { base: string }) {
    const { progress, watch } = useExportProgress(`${base}/export`);

    const exportCsv = () =>
        router.post(
            `${base}/export`,
            {},
            { async: true, only: ['project'], preserveScroll: true, preserveUrl: true, onSuccess: watch },
        );

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                render={<Button variant="outline" size="sm" className="w-32 tabular-nums" aria-live="polite" />}
            >
                <Download /> {label(progress)}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuGroup>
                    <DropdownMenuItem disabled={progress !== null} onClick={exportCsv}>
                        Email me a CSV
                    </DropdownMenuItem>
                    <DropdownMenuItem render={<a href={`${base}/tasks`} download />}>Download JSON</DropdownMenuItem>
                </DropdownMenuGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

const label = (progress: ProgressEvent | null) =>
    progress?.state === 'writing'
        ? `Writing ${progress.percent ?? 0}%`
        : progress?.state === 'emailing'
          ? 'Emailing…'
          : 'Export';

function useExportProgress(url: string) {
    const [watching, setWatching] = useState(false);
    const [progress, setProgress] = useState<ProgressEvent | null>(null);

    useEffect(() => {
        if (!watching) return;
        const source = new EventSource(url);
        // The same bar Inertia shows for slow visits, driven by the export's own progress.
        topBar.start();
        const stop = () => {
            topBar.finish();
            setWatching(false);
            setProgress(null);
        };

        source.addEventListener('progress', (event: MessageEvent<string>) => {
            try {
                const next = JSON.parse(event.data) as ProgressEvent;
                setProgress(next);
                if (next.state === 'writing') topBar.set((next.percent ?? 0) / 100);
                if (next.state === 'done') {
                    toast.success('Your CSV is in your email.');
                    stop();
                } else if (next.state === 'failed') {
                    toast.error(next.error || 'The export failed. Your Inbox says why.');
                    stop();
                }
            } catch {
                stop();
            }
        });
        source.addEventListener('error', stop);

        return () => {
            source.close();
            topBar.finish();
        };
    }, [url, watching]);

    return { progress, watch: () => setWatching(true) };
}
