import { usePage, WhenMounted } from '@inertiajs/react';
import { useEchoPresence } from '@laravel/echo-react';
import { useEffect, useState } from 'react';

import { Avatar } from '@/components/Avatar';
import type { UserSummary } from '@/types/shipyard';

const realtime = Boolean(import.meta.env.VITE_REVERB_APP_KEY);

export function Viewers({ projectId }: { projectId: number }) {
    const me = usePage().props.auth.user;

    return (
        <div className="flex h-7 items-center">
            {realtime ? (
                <WhenMounted fallback={<ViewerStack members={me ? [me] : []} />}>
                    <PresenceStack key={projectId} projectId={projectId} me={me} />
                </WhenMounted>
            ) : (
                <span className="text-xs text-muted-foreground">Real-time is off (set VITE_REVERB_APP_KEY)</span>
            )}
        </div>
    );
}

function PresenceStack({ projectId, me }: { projectId: number; me: UserSummary | null }) {
    const [members, setMembers] = useState<UserSummary[]>(me ? [me] : []);
    const { channel } = useEchoPresence(`projects.${projectId}.viewers`);

    useEffect(() => {
        channel()
            ?.here((present: UserSummary[]) => setMembers(present))
            .joining((member: UserSummary) =>
                setMembers((current) => [...current.filter((m) => m.id !== member.id), member]),
            )
            .leaving((member: UserSummary) => setMembers((current) => current.filter((m) => m.id !== member.id)));
    }, [channel]);

    return <ViewerStack members={members} />;
}

export function ViewerStack({ members }: { members: UserSummary[] }) {
    if (members.length === 0) return <span className="text-xs text-muted-foreground">Connecting…</span>;

    return (
        <span className="flex items-center gap-2">
            <span className="flex -space-x-2">
                {members.slice(0, 5).map((member) => (
                    <Avatar key={member.id} user={member} />
                ))}
            </span>
            <span className="text-xs text-muted-foreground">
                {members.length === 1 ? 'Only you here' : `${members.length} viewing now`}
            </span>
            <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
            </span>
        </span>
    );
}
