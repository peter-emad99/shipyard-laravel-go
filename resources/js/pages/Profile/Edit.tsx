import { Form, router, useForm, usePage } from '@inertiajs/react';
import { CopyIcon, KeyRoundIcon, LogOutIcon, ShieldAlertIcon, Trash2Icon } from 'lucide-react';
import { useState } from 'react';

import { LearnBadge } from '@/components/LearnBadge';
import { userInitials } from '@/components/StatusBadge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { AppLayout } from '@/layouts/AppLayout';
import type { Preferences, SharedProps, UserSummary } from '@/types/shipyard';

interface Props {
    profile: UserSummary;
    has_api_token: boolean;
    must_verify: boolean;
    preferences: Preferences;
}

export default function ProfileEdit({ profile, has_api_token, must_verify, preferences }: Props) {
    const page = usePage<SharedProps>();
    const newToken = typeof page.flash.api_token === 'string' ? page.flash.api_token : null;
    const [copied, setCopied] = useState(false);

    const profileForm = useForm<{ name: string; email: string; avatar: File | null }>({
        name: profile.name,
        email: profile.email,
        avatar: null,
    });

    function saveProfile(e: React.FormEvent) {
        e.preventDefault();
        profileForm.post('/profile', {
            forceFormData: true,
            preserveScroll: true,
        });
    }

    function updatePreferences(patch: Partial<Preferences>) {
        router.patch('/preferences', patch, { preserveScroll: true });
    }

    async function copyToken() {
        if (!newToken) return;
        await navigator.clipboard.writeText(newToken);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    }

    return (
        <AppLayout
            title="Profile & Security"
            actions={<LearnBadge lessonId="profile-security" label="Auth & Bearer Guard" />}
        >
            <div className="mx-auto flex w-full max-w-3xl flex-col gap-6">
                {must_verify && (
                    <Alert>
                        <AlertTitle>Email unverified</AlertTitle>
                        <AlertDescription>
                            Check your email or local queue logs for your verification link.
                        </AlertDescription>
                    </Alert>
                )}

                <Card>
                    <CardHeader>
                        <CardTitle>Profile Information</CardTitle>
                        <CardDescription>
                            Update your display name, email address, and public avatar stored on the{' '}
                            <code className="font-mono">public</code> disk.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={saveProfile} className="flex flex-col gap-5">
                            <div className="flex items-center gap-4">
                                <Avatar className="size-14">
                                    {profile.avatar_url && <AvatarImage src={profile.avatar_url} alt={profile.name} />}
                                    <AvatarFallback>{userInitials(profile.name)}</AvatarFallback>
                                </Avatar>
                                <div className="flex flex-col gap-1">
                                    <Input
                                        type="file"
                                        accept="image/*"
                                        onChange={(e) => profileForm.setData('avatar', e.target.files?.[0] ?? null)}
                                        className="max-w-xs"
                                    />
                                    {profileForm.errors.avatar && (
                                        <p className="text-xs text-destructive">{profileForm.errors.avatar}</p>
                                    )}
                                </div>
                            </div>

                            <FieldGroup>
                                <Field data-invalid={Boolean(profileForm.errors.name)}>
                                    <FieldLabel htmlFor="profile-name">Name</FieldLabel>
                                    <Input
                                        id="profile-name"
                                        value={profileForm.data.name}
                                        onChange={(e) => profileForm.setData('name', e.target.value)}
                                        required
                                    />
                                    {profileForm.errors.name && <FieldError>{profileForm.errors.name}</FieldError>}
                                </Field>

                                <Field data-invalid={Boolean(profileForm.errors.email)}>
                                    <FieldLabel htmlFor="profile-email">Email</FieldLabel>
                                    <Input
                                        id="profile-email"
                                        type="email"
                                        value={profileForm.data.email}
                                        onChange={(e) => profileForm.setData('email', e.target.value)}
                                        required
                                    />
                                    {profileForm.errors.email && <FieldError>{profileForm.errors.email}</FieldError>}
                                </Field>
                            </FieldGroup>

                            <div>
                                <Button type="submit" disabled={profileForm.processing}>
                                    {profileForm.processing && <Spinner data-icon="inline-start" />}
                                    Save profile
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Preferences</CardTitle>
                        <CardDescription>
                            Stored in a typed <code className="font-mono">db.JSON[models.Preferences]</code> column and
                            updated with <code className="font-mono">PATCH /preferences</code>.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                                <p className="text-sm font-medium">Theme</p>
                                <p className="text-xs text-muted-foreground">Choose your interface appearance.</p>
                            </div>
                            <ToggleGroup
                                value={[preferences.theme]}
                                onValueChange={(vals) =>
                                    vals[0] && updatePreferences({ theme: vals[0] as Preferences['theme'] })
                                }
                                variant="outline"
                                size="sm"
                            >
                                <ToggleGroupItem value="system">System</ToggleGroupItem>
                                <ToggleGroupItem value="light">Light</ToggleGroupItem>
                                <ToggleGroupItem value="dark">Dark</ToggleGroupItem>
                            </ToggleGroup>
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <p className="text-sm font-medium">Daily due-soon email digest</p>
                                <p className="text-xs text-muted-foreground">
                                    Receive email reminders when tasks are due tomorrow.
                                </p>
                            </div>
                            <Switch
                                checked={preferences.digest}
                                onCheckedChange={(checked) => updatePreferences({ digest: checked })}
                            />
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <div>
                                <p className="text-sm font-medium">Learning Mode</p>
                                <p className="text-xs text-muted-foreground">
                                    Show interactive Go source code badges across Shipyard.
                                </p>
                            </div>
                            <Switch
                                checked={preferences.learning_mode}
                                onCheckedChange={(checked) => updatePreferences({ learning_mode: checked })}
                            />
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                            <CardTitle className="flex items-center gap-2">
                                <KeyRoundIcon className="size-4" />
                                Personal API Token
                            </CardTitle>
                            <CardDescription>
                                Authenticates <code className="font-mono">/api/me</code>,{' '}
                                <code className="font-mono">/api/tasks</code>, and{' '}
                                <code className="font-mono">/api/tasks/&#123;task&#125;/completion</code> via{' '}
                                <code className="font-mono">auth.Via</code>.
                            </CardDescription>
                        </div>
                        <Badge variant={has_api_token ? 'default' : 'outline'}>
                            {has_api_token ? 'Active' : 'None'}
                        </Badge>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-4">
                        {newToken && (
                            <Alert>
                                <AlertTitle>Copy your new API token now</AlertTitle>
                                <AlertDescription className="flex flex-col gap-2">
                                    <p>Only its SHA-256 hash is stored in SQLite, so it cannot be displayed again.</p>
                                    <div className="flex items-center gap-2">
                                        <code className="flex-1 truncate rounded bg-muted px-2 py-1 font-mono text-xs">
                                            {newToken}
                                        </code>
                                        <Button size="xs" variant="outline" onClick={() => void copyToken()}>
                                            <CopyIcon data-icon="inline-start" />
                                            {copied ? 'Copied' : 'Copy'}
                                        </Button>
                                    </div>
                                </AlertDescription>
                            </Alert>
                        )}

                        <div className="flex flex-wrap gap-2">
                            <Button size="sm" onClick={() => router.post('/api-token', {}, { preserveScroll: true })}>
                                {has_api_token ? 'Rotate API token' : 'Generate API token'}
                            </Button>
                            {has_api_token && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => router.delete('/api-token', { preserveScroll: true })}
                                >
                                    Revoke token
                                </Button>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="grid gap-6 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base">Change Password</CardTitle>
                            <CardDescription>
                                Uses <code className="font-mono">auth.UpdatePassword</code> and logs out other devices.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form action="/password" method="put" resetOnSuccess disableWhileProcessing>
                                {({ errors, processing }) => (
                                    <div className="flex flex-col gap-4">
                                        <FieldGroup>
                                            <Field data-invalid={Boolean(errors.current_password)}>
                                                <FieldLabel htmlFor="current_password">Current password</FieldLabel>
                                                <Input
                                                    id="current_password"
                                                    name="current_password"
                                                    type="password"
                                                    required
                                                />
                                                {errors.current_password && (
                                                    <FieldError>{errors.current_password}</FieldError>
                                                )}
                                            </Field>
                                            <Field data-invalid={Boolean(errors.password)}>
                                                <FieldLabel htmlFor="new_password">New password</FieldLabel>
                                                <Input id="new_password" name="password" type="password" required />
                                                {errors.password && <FieldError>{errors.password}</FieldError>}
                                            </Field>
                                            <Field>
                                                <FieldLabel htmlFor="new_password_confirmation">
                                                    Confirm new password
                                                </FieldLabel>
                                                <Input
                                                    id="new_password_confirmation"
                                                    name="password_confirmation"
                                                    type="password"
                                                    required
                                                />
                                            </Field>
                                        </FieldGroup>
                                        <Button type="submit" size="sm" disabled={processing}>
                                            {processing && <Spinner data-icon="inline-start" />}
                                            Update password
                                        </Button>
                                    </div>
                                )}
                            </Form>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-base">
                                <LogOutIcon className="size-4" />
                                Log Out Other Devices
                            </CardTitle>
                            <CardDescription>
                                Rehashes your password with a new bcrypt salt so every other session expires
                                immediately.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Form action="/other-sessions" method="delete" resetOnSuccess disableWhileProcessing>
                                {({ errors, processing }) => (
                                    <div className="flex flex-col gap-4">
                                        <FieldGroup>
                                            <Field data-invalid={Boolean(errors.password)}>
                                                <FieldLabel htmlFor="other_sessions_password">
                                                    Confirm current password
                                                </FieldLabel>
                                                <Input
                                                    id="other_sessions_password"
                                                    name="password"
                                                    type="password"
                                                    required
                                                />
                                                <FieldDescription>This browser stays signed in.</FieldDescription>
                                                {errors.password && <FieldError>{errors.password}</FieldError>}
                                            </Field>
                                        </FieldGroup>
                                        <Button type="submit" variant="outline" size="sm" disabled={processing}>
                                            {processing && <Spinner data-icon="inline-start" />}
                                            Log out other devices
                                        </Button>
                                    </div>
                                )}
                            </Form>
                        </CardContent>
                    </Card>
                </div>

                <Card className="border-destructive/40">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-base text-destructive">
                            <ShieldAlertIcon className="size-4" />
                            Delete Account
                        </CardTitle>
                        <CardDescription>
                            Permanently delete your account, owned projects, and sessions.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Form action="/profile" method="delete" disableWhileProcessing>
                            {({ errors, processing }) => (
                                <div className="flex flex-wrap items-end gap-3">
                                    <Field className="max-w-xs flex-1" data-invalid={Boolean(errors.current_password)}>
                                        <FieldLabel htmlFor="delete_password">Confirm password</FieldLabel>
                                        <Input id="delete_password" name="current_password" type="password" required />
                                        {errors.current_password && <FieldError>{errors.current_password}</FieldError>}
                                    </Field>
                                    <Button type="submit" variant="destructive" size="sm" disabled={processing}>
                                        <Trash2Icon data-icon="inline-start" />
                                        Delete account
                                    </Button>
                                </div>
                            )}
                        </Form>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
