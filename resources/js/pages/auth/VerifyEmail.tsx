import { Form, Link } from '@inertiajs/react';

import { SubmitButton } from '@/components/FormParts';
import { Explain } from '@/learn/Explain';

export default function VerifyEmail({ email }: { email: string }) {
    return (
        <Explain id="auth.verify">
            <div className="grid gap-5">
                <div className="grid gap-1">
                    <h1 className="text-xl font-semibold">Verify your email</h1>
                    <p className="text-sm text-muted-foreground">
                        We sent a signed verification link to <strong>{email}</strong>. Open it (check your terminal
                        mail log locally) to unlock the workspace.
                    </p>
                </div>

                <Form action="/verify-email" method="post" disableWhileProcessing className="grid gap-3">
                    {() => <SubmitButton className="w-full">Resend verification email</SubmitButton>}
                </Form>

                <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <Link href="/profile" className="underline">
                        Update email address
                    </Link>
                    <Link href="/logout" method="post" as="button" className="underline">
                        Log out
                    </Link>
                </div>
            </div>
        </Explain>
    );
}
