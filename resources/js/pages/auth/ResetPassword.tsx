import { Form, Link } from '@inertiajs/react';

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function ResetPassword({ token, email, valid }: { token: string; email: string; valid: boolean }) {
    return (
        <AuthLayout title="Choose a new password" description="Your reset link is single-use and valid for 60 minutes.">
            {!valid && (
                <Alert variant="destructive" className="mb-4">
                    <AlertDescription>This password reset link is invalid or has expired.</AlertDescription>
                </Alert>
            )}

            <Form action="/reset-password" method="post" disableWhileProcessing>
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <input type="hidden" name="token" value={token} />
                        <FieldGroup>
                            <Field data-invalid={Boolean(errors.email)}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    defaultValue={email}
                                    readOnly
                                    autoComplete="username"
                                    aria-invalid={Boolean(errors.email)}
                                />
                                {errors.email && <FieldError>{errors.email}</FieldError>}
                            </Field>

                            <Field data-invalid={Boolean(errors.password)}>
                                <FieldLabel htmlFor="password">New password</FieldLabel>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    aria-invalid={Boolean(errors.password)}
                                />
                                {errors.password && <FieldError>{errors.password}</FieldError>}
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="password_confirmation">Confirm new password</FieldLabel>
                                <Input
                                    id="password_confirmation"
                                    name="password_confirmation"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                />
                            </Field>
                        </FieldGroup>

                        <Button type="submit" disabled={processing} className="w-full">
                            {processing && <Spinner data-icon="inline-start" />}
                            Reset password
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            <Link href="/login" className="underline underline-offset-4">
                                Back to login
                            </Link>
                        </p>
                    </div>
                )}
            </Form>
        </AuthLayout>
    );
}
