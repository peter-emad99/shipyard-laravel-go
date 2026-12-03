import { Form, router } from '@inertiajs/react';
import { MailCheckIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AuthLayout } from '@/layouts/AuthLayout';

export default function VerifyEmail({ email }: { email: string }) {
    return (
        <AuthLayout
            title="Verify your email address"
            description={`We sent a verification link to ${email}. Open the link in your inbox (or local log output) to continue.`}
        >
            <div className="flex flex-col gap-4">
                <div className="flex items-center gap-3 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
                    <MailCheckIcon className="size-4 shrink-0 text-foreground" />
                    <span>In local development, sent emails are printed to the queue worker terminal output.</span>
                </div>

                <Form action="/verify-email" method="post" disableWhileProcessing>
                    {({ processing }) => (
                        <Button type="submit" disabled={processing} className="w-full">
                            {processing && <Spinner data-icon="inline-start" />}
                            Resend verification email
                        </Button>
                    )}
                </Form>

                <Button variant="ghost" size="sm" onClick={() => router.post('/logout')}>
                    Log out
                </Button>
            </div>
        </AuthLayout>
    );
}
