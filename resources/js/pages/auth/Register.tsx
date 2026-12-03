import { Form, Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function Register() {
    return (
        <AuthLayout title="Create your account" description="Start tracking projects and exploring Laravel for Go.">
            <Form action="/register" method="post" disableWhileProcessing>
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <FieldGroup>
                            <Field data-invalid={Boolean(errors.name)}>
                                <FieldLabel htmlFor="name">Name</FieldLabel>
                                <Input
                                    id="name"
                                    name="name"
                                    autoComplete="name"
                                    required
                                    aria-invalid={Boolean(errors.name)}
                                />
                                {errors.name && <FieldError>{errors.name}</FieldError>}
                            </Field>

                            <Field data-invalid={Boolean(errors.email)}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    autoComplete="username"
                                    required
                                    aria-invalid={Boolean(errors.email)}
                                />
                                {errors.email && <FieldError>{errors.email}</FieldError>}
                            </Field>

                            <Field data-invalid={Boolean(errors.password)}>
                                <FieldLabel htmlFor="password">Password</FieldLabel>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="new-password"
                                    required
                                    aria-invalid={Boolean(errors.password)}
                                />
                                <FieldDescription>At least 8 characters with letters and numbers.</FieldDescription>
                                {errors.password && <FieldError>{errors.password}</FieldError>}
                            </Field>

                            <Field>
                                <FieldLabel htmlFor="password_confirmation">Confirm password</FieldLabel>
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
                            Create account
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            Already registered?{' '}
                            <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
                                Log in
                            </Link>
                        </p>
                    </div>
                )}
            </Form>
        </AuthLayout>
    );
}
