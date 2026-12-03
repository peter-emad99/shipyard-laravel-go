import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/FormParts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';

interface Props {
    token: string;
    email: string;
    valid: boolean;
}

export default function ResetPassword({ token, email, valid }: Props) {
    if (!valid) {
        return (
            <Explain id="auth.password">
                <div className="grid gap-4 text-center">
                    <h1 className="text-xl font-semibold">That reset link has expired</h1>
                    <p className="text-sm text-muted-foreground">
                        Password reset links can only be used once and expire after an hour.
                    </p>
                    <Button nativeButton={false} render={<Link href="/forgot-password" />}>
                        Request a new link
                    </Button>
                </div>
            </Explain>
        );
    }

    return (
        <Explain id="auth.password">
            <div className="grid gap-6">
                <div className="grid gap-1">
                    <h1 className="text-xl font-semibold">Choose a new password</h1>
                    <p className="text-sm text-muted-foreground">Resetting password for {email}.</p>
                </div>

                <Form
                    action="/reset-password"
                    method="post"
                    resetOnError={['password', 'password_confirmation']}
                    disableWhileProcessing
                    className="grid gap-4"
                >
                    {({ errors }) => (
                        <>
                            <input type="hidden" name="token" value={token} />
                            <input type="hidden" name="email" value={email} />
                            <Field label="New password" error={errors.password}>
                                <Input type="password" name="password" autoComplete="new-password" autoFocus required />
                            </Field>
                            <Field label="Confirm new password" error={errors.password_confirmation}>
                                <Input
                                    type="password"
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    required
                                />
                            </Field>
                            <SubmitButton className="w-full">Reset password</SubmitButton>
                        </>
                    )}
                </Form>
            </div>
        </Explain>
    );
}
