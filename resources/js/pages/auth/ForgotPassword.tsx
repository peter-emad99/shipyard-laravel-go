import { Form, Link } from '@inertiajs/react';

import { Field } from '@/components/Field';
import { SubmitButton } from '@/components/FormParts';
import { Input } from '@/components/ui/input';
import { Explain } from '@/learn/Explain';

export default function ForgotPassword() {
    return (
        <Explain id="auth.password">
            <div className="grid gap-6">
                <div className="grid gap-1">
                    <h1 className="text-xl font-semibold">Reset your password</h1>
                    <p className="text-sm text-muted-foreground">
                        Enter your email and we’ll send a reset link (logged locally in the terminal).
                    </p>
                </div>

                <Form action="/forgot-password" method="post" disableWhileProcessing className="grid gap-4">
                    {({ errors }) => (
                        <>
                            <Field label="Email" error={errors.email}>
                                <Input type="email" name="email" autoComplete="email" autoFocus required />
                            </Field>
                            <SubmitButton className="w-full">Send reset link</SubmitButton>
                        </>
                    )}
                </Form>

                <p className="text-center text-sm text-muted-foreground">
                    <Link href="/login" className="underline">
                        ← Back to log in
                    </Link>
                </p>
            </div>
        </Explain>
    );
}
