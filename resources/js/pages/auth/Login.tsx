import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/FormParts';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Explain } from '@/learn/Explain';

export default function Login() {
    return (
        <Explain id="auth.login">
            <div className="grid gap-6">
                <div className="grid gap-1">
                    <h1 className="text-xl font-semibold">Welcome back</h1>
                    <p className="text-sm text-muted-foreground">Log in to your Shipyard workspace.</p>
                </div>

                <Form
                    action="/login"
                    method="post"
                    resetOnError={['password']}
                    disableWhileProcessing
                    className="grid gap-4"
                >
                    {({ errors }) => (
                        <>
                            <Field label="Email" error={errors.email}>
                                <Input
                                    type="email"
                                    name="email"
                                    autoComplete="email"
                                    autoFocus
                                    required
                                    defaultValue="test@example.com"
                                />
                            </Field>
                            <Field label="Password" error={errors.password}>
                                <Input
                                    type="password"
                                    name="password"
                                    autoComplete="current-password"
                                    required
                                    defaultValue="password"
                                />
                            </Field>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Checkbox id="remember" name="remember" value="1" />
                                    <Label htmlFor="remember" className="text-sm font-normal">
                                        Remember me
                                    </Label>
                                </div>
                                <Link href="/forgot-password" className="text-xs text-muted-foreground hover:underline">
                                    Forgot password?
                                </Link>
                            </div>
                            <SubmitButton className="w-full">Log in</SubmitButton>
                        </>
                    )}
                </Form>

                <p className="text-center text-sm text-muted-foreground">
                    New here?{' '}
                    <Link href="/register" className="font-medium text-foreground underline">
                        Create an account
                    </Link>
                </p>
            </div>
        </Explain>
    );
}
