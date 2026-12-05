import { Avatar as AvatarRoot, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { UserSummary } from '@/types/shipyard';

type Person = Pick<UserSummary, 'name'> & { avatar_url?: string | null; avatar_path?: string | null };

export function Avatar({ user, className }: { user: Person; className?: string }) {
    const src = user.avatar_url ?? (user.avatar_path ? `/storage/${user.avatar_path}` : null);

    return (
        <AvatarRoot title={user.name} className={cn('size-7 ring-2 ring-background', className)}>
            {src && <AvatarImage src={src} alt={user.name} className="object-cover" />}
            <AvatarFallback className="bg-muted text-[11px] font-medium text-muted-foreground">
                {initials(user.name)}
            </AvatarFallback>
        </AvatarRoot>
    );
}
