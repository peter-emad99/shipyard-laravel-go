import { useHttp } from '@inertiajs/react';
import { CheckIcon, ChevronsUpDownIcon, UserXIcon } from 'lucide-react';
import { useEffect, useState } from 'react';

import { userInitials } from '@/components/StatusBadge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Spinner } from '@/components/ui/spinner';
import type { AssignableMember, UserSummary } from '@/types/shipyard';

interface Props {
    projectSlug: string;
    value: UserSummary | null;
    disabled?: boolean;
    onSelect: (userId: number | null) => void;
}

export function AssigneePicker({ projectSlug, value, disabled, onSelect }: Props) {
    const [open, setOpen] = useState(false);
    const [filter, setFilter] = useState('');
    const http = useHttp<Record<string, never>, AssignableMember[]>({});

    useEffect(() => {
        if (open && !http.response && !http.processing) {
            void http.get(`/projects/${projectSlug}/members`);
        }
    }, [open, projectSlug, http]);

    const members = http.response ?? [];
    const filtered = members.filter((m) => `${m.name} ${m.email}`.toLowerCase().includes(filter.trim().toLowerCase()));

    return (
        <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger
                render={
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={disabled}
                        className="w-full justify-between"
                    />
                }
            >
                <span className="flex items-center gap-2 truncate">
                    {value ? (
                        <>
                            <Avatar className="size-5">
                                {value.avatar_url && <AvatarImage src={value.avatar_url} alt={value.name} />}
                                <AvatarFallback className="text-[10px]">{userInitials(value.name)}</AvatarFallback>
                            </Avatar>
                            <span className="truncate">{value.name}</span>
                        </>
                    ) : (
                        <span className="text-muted-foreground">Unassigned</span>
                    )}
                </span>
                <ChevronsUpDownIcon data-icon="inline-end" className="text-muted-foreground" />
            </PopoverTrigger>
            <PopoverContent align="start" className="w-72 p-2">
                <div className="flex flex-col gap-2">
                    <Input
                        value={filter}
                        onChange={(e) => setFilter(e.target.value)}
                        placeholder="Filter project members..."
                        className="h-8 text-xs"
                    />

                    {http.processing ? (
                        <div className="flex items-center justify-center gap-2 py-4 text-xs text-muted-foreground">
                            <Spinner />
                            Loading members...
                        </div>
                    ) : (
                        <ScrollArea className="max-h-56">
                            <div className="flex flex-col gap-0.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        onSelect(null);
                                        setOpen(false);
                                    }}
                                    className="flex items-center justify-between rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted"
                                >
                                    <span className="flex items-center gap-2 text-muted-foreground">
                                        <UserXIcon className="size-3.5" />
                                        Unassigned
                                    </span>
                                    {!value && <CheckIcon className="size-3.5" />}
                                </button>

                                {filtered.map((member) => {
                                    const selected = value?.id === member.id;
                                    return (
                                        <button
                                            key={member.id}
                                            type="button"
                                            onClick={() => {
                                                onSelect(member.id);
                                                setOpen(false);
                                            }}
                                            className="flex items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-xs hover:bg-muted"
                                        >
                                            <span className="flex min-w-0 items-center gap-2">
                                                <Avatar className="size-5 shrink-0">
                                                    {member.avatar_url && (
                                                        <AvatarImage src={member.avatar_url} alt={member.name} />
                                                    )}
                                                    <AvatarFallback className="text-[10px]">
                                                        {userInitials(member.name)}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <span className="truncate font-medium">{member.name}</span>
                                            </span>
                                            <span className="flex shrink-0 items-center gap-1.5">
                                                <Badge variant="outline" className="text-[10px]">
                                                    {member.open_tasks} open
                                                </Badge>
                                                {selected && <CheckIcon className="size-3.5" />}
                                            </span>
                                        </button>
                                    );
                                })}
                            </div>
                        </ScrollArea>
                    )}
                </div>
            </PopoverContent>
        </Popover>
    );
}
