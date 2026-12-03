import { Form, Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function ForgotPassword() {
    return (
        <AuthLayout
            title="Reset your password"
            description="Enter your email address and we'll send you a one-time password reset link."
        >
            <Form action="/forgot-password" method="post" disableWhileProcessing>
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <FieldGroup>
                            <Field data-invalid={Boolean(errors.email)}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    required
                                    aria-invalid={Boolean(errors.email)}
                                />
                                {errors.email && <FieldError>{errors.email}</FieldError>}
                            </Field>
                        </FieldGroup>

                        <Button type="submit" disabled={processing} className="w-full">
                            {processing && <Spinner data-icon="inline-start" />}
                            Email reset link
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
