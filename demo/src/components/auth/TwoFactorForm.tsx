import { motion, type MotionProps } from 'motion/react';
import { Loader2 } from 'lucide-react';
import { useForm } from '@tanstack/react-form';
import { useRouter } from '@tanstack/react-router';
import { z } from 'zod';
import { authClient } from '@/lib/auth-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useTwoFactorFlow } from '@/features/auth/use-two-factor-flow';
import { useMotion } from '@/lib/motion-provider';

const totpSchema = z.object({
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

export function TwoFactorForm() {
    const router = useRouter();
    const { data: session } = authClient.useSession();
    const { verifyCode, loading } = useTwoFactorFlow();
    const { variants } = useMotion();

    const form = useForm({
        defaultValues: { code: '' },
        validators: { onChange: totpSchema },
        onSubmit: async ({ value }) => {
            const ok = await verifyCode(value.code);
            if (!ok) form.setFieldValue('code', '');
        },
    });

    if (!session) {
        return (
            <div className="space-y-4">
                <div className="rounded-lg border border-dashed p-6 text-center">
                    <p className="text-sm text-muted-foreground">
                        2FA verification is shown here when a sign-in requires a second factor.
                    </p>
                    <p className="mt-2 text-xs text-muted-foreground">
                        Sign in with email or phone first — if 2FA is enabled on your account you will be prompted here.
                    </p>
                </div>
                <p className="text-center text-sm text-muted-foreground">
                    To set up 2FA, sign in first and visit your{' '}
                    <button
                        type="button"
                        className="underline hover:text-foreground"
                        onClick={() => router.navigate({ to: '/profile' })}
                    >
                        profile page
                    </button>
                    .
                </p>
            </div>
        );
    }

    return (
        <motion.form
            {...(variants.fadeInUp as MotionProps)}
            onSubmit={(event) => {
                event.preventDefault();
                void form.handleSubmit();
            }}
            className="space-y-4"
        >
            <div className="text-center">
                <p className="text-sm text-muted-foreground">
                    You're signed in as <strong>{session.user.email || session.user.name}</strong>. If your account has
                    2FA enabled, enter the code from your authenticator app.
                </p>
            </div>

            <form.Field
                name="code"
                children={(field) => (
                    <div className="space-y-1.5">
                        <Label htmlFor={field.name}>Authenticator code</Label>
                        <Input
                            id={field.name}
                            type="text"
                            inputMode="numeric"
                            placeholder="123456"
                            maxLength={6}
                            value={field.state.value}
                            onBlur={field.handleBlur}
                            onChange={(event) => {
                                const digits = event.target.value.replace(/\D/g, '').slice(0, 6);
                                field.handleChange(digits);
                                if (digits.length === 6) {
                                    void form.handleSubmit();
                                }
                            }}
                            className="text-center text-lg tracking-widest"
                            required
                        />
                    </div>
                )}
            />

            <form.Subscribe
                selector={(state) => ({ canSubmit: state.canSubmit })}
                children={({ canSubmit }) => (
                    <Button type="submit" className="w-full" disabled={loading || !canSubmit}>
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        Verify
                    </Button>
                )}
            />

            <p className="text-center text-xs text-muted-foreground">
                To manage 2FA (enable / disable / backup codes), go to your{' '}
                <button
                    type="button"
                    className="underline hover:text-foreground"
                    onClick={() => router.navigate({ to: '/profile' })}
                >
                    profile
                </button>
                .
            </p>
        </motion.form>
    );
}
