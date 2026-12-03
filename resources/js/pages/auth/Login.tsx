import { Form, Link } from '@inertiajs/react';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function Login() {
    return (
        <AuthLayout title="Log in to Shipyard" description="Sign in with your workspace email and password.">
            <Form action="/login" method="post" disableWhileProcessing>
                {({ errors, processing }) => (
                    <div className="flex flex-col gap-5">
                        <FieldGroup>
                            <Field data-invalid={Boolean(errors.email)}>
                                <FieldLabel htmlFor="email">Email</FieldLabel>
                                <Input
                                    id="email"
                                    name="email"
                                    type="email"
                                    defaultValue="test@example.com"
                                    autoComplete="username"
                                    required
                                    aria-invalid={Boolean(errors.email)}
                                />
                                {errors.email && <FieldError>{errors.email}</FieldError>}
                            </Field>

                            <Field data-invalid={Boolean(errors.password)}>
                                <div className="flex items-center justify-between">
                                    <FieldLabel htmlFor="password">Password</FieldLabel>
                                    <Link
                                        href="/forgot-password"
                                        className="text-xs text-muted-foreground hover:text-foreground"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                                <Input
                                    id="password"
                                    name="password"
                                    type="password"
                                    defaultValue="password"
                                    autoComplete="current-password"
                                    required
                                    aria-invalid={Boolean(errors.password)}
                                />
                                {errors.password && <FieldError>{errors.password}</FieldError>}
                            </Field>

                            <Field orientation="horizontal">
                                <Checkbox id="remember" name="remember" value="true" />
                                <FieldLabel htmlFor="remember" className="font-normal">
                                    Remember me on this device
                                </FieldLabel>
                            </Field>
                        </FieldGroup>

                        <Button type="submit" disabled={processing} className="w-full">
                            {processing && <Spinner data-icon="inline-start" />}
                            Log in
                        </Button>

                        <p className="text-center text-xs text-muted-foreground">
                            Need an account?{' '}
                            <Link href="/register" className="font-medium text-foreground underline underline-offset-4">
                                Create one
                            </Link>
                        </p>
                    </div>
                )}
            </Form>
        </AuthLayout>
    );
}
