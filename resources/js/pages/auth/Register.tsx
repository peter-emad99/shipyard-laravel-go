import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/FormParts';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Explain } from '@/learn/Explain';

export default function Register() {
    return (
        <Explain id="auth.register">
            <div className="grid gap-6">
                <div className="grid gap-1">
                    <h1 className="text-xl font-semibold">Create your account</h1>
                    <p className="text-sm text-muted-foreground">
                        Signing up starts the durable onboarding workflow and sends a verification email.
                    </p>
                </div>

                <Form
                    action="/register"
                    method="post"
                    resetOnError={['password', 'password_confirmation']}
                    disableWhileProcessing
                    className="grid gap-4"
                >
                    {({ errors }) => (
                        <>
                            <Field label="Name" error={errors.name}>
                                <Input name="name" autoComplete="name" autoFocus required />
                            </Field>
                            <Field label="Email" error={errors.email}>
                                <Input type="email" name="email" autoComplete="email" required />
                            </Field>
                            <Field
                                label="Password"
                                error={errors.password}
                                hint="At least 8 characters with letters and numbers."
                            >
                                <Input type="password" name="password" autoComplete="new-password" required />
                            </Field>
                            <Field label="Confirm password" error={errors.password_confirmation}>
                                <Input
                                    type="password"
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    required
                                />
                            </Field>
                            <div className="grid gap-1">
                                <div className="flex items-start gap-2">
                                    <Checkbox
                                        id="terms"
                                        name="terms"
                                        value="on"
                                        className="mt-0.5"
                                        aria-invalid={Boolean(errors.terms)}
                                    />
                                    <Label
                                        htmlFor="terms"
                                        className="text-xs leading-relaxed font-normal text-muted-foreground"
                                    >
                                        I accept the demo terms of service.
                                    </Label>
                                </div>
                                {errors.terms && <span className="text-xs text-destructive">{errors.terms}</span>}
                            </div>
                            <SubmitButton className="w-full">Create account</SubmitButton>
                        </>
                    )}
                </Form>

                <p className="text-center text-sm text-muted-foreground">
                    Already have an account?{' '}
                    <Link href="/login" className="font-medium text-foreground underline">
                        Log in
                    </Link>
                </p>
            </div>
        </Explain>
    );
}
