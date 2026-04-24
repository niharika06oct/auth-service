import { createFileRoute, redirect } from '@tanstack/react-router';
import { useState } from 'react';
import { motion, type MotionProps } from 'motion/react';
import { useForm } from '@tanstack/react-form';
import { useMutation } from '@tanstack/react-query';
import { z } from 'zod';
import { QRCodeSVG } from 'qrcode.react';
import { Loader2, ShieldCheck, ShieldOff, Copy, Check, LogOut } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useSessionActions } from '@/features/auth/use-session-actions';
import { useTwoFactorManagement } from '@/features/auth/use-two-factor-flow';
import { runAuthCall, toastAuthError } from '@/features/auth/auth-mutation';
import { getSessionServerFn } from '@/lib/server-session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/profile')({
    beforeLoad: async () => {
        const session = await getSessionServerFn();
        if (!session) throw redirect({ to: '/login' });
    },
    component: ProfilePage,
});

type ClientSession = NonNullable<ReturnType<typeof authClient.useSession>['data']>;

function ProfilePage() {
    const { data: session, isPending } = authClient.useSession();
    const { variants } = useMotion();

    if (isPending) {
        return (
            <div className="flex h-64 items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
            </div>
        );
    }

    if (!session) return null;

    return (
        <div className="space-y-8 max-w-xl mx-auto">
            <motion.div {...(variants.fadeInDown as MotionProps)}>
                <h1 className="text-2xl font-bold">Profile</h1>
                <p className="text-muted-foreground">Manage your account and security settings.</p>
            </motion.div>

            <motion.div {...(variants.cardContainer as MotionProps)} className="space-y-6">
                <motion.div {...(variants.cardItem as MotionProps)}>
                    <UserInfoCard session={session} />
                </motion.div>

                <motion.div {...(variants.cardItem as MotionProps)}>
                    <TwoFactorCard session={session} />
                </motion.div>

                <motion.div {...(variants.cardItem as MotionProps)}>
                    <SignOutCard />
                </motion.div>
            </motion.div>
        </div>
    );
}

const userInfoSchema = z.object({
    name: z.string().min(1, 'Name is required'),
});

function UserInfoCard({ session }: { session: ClientSession }) {
    const updateUserMutation = useMutation({
        mutationFn: (vars: { name: string }) => runAuthCall(() => authClient.updateUser(vars)),
    });

    const form = useForm({
        defaultValues: { name: session.user.name ?? '' },
        validators: { onChange: userInfoSchema },
        onSubmit: async ({ value }) => {
            try {
                await updateUserMutation.mutateAsync({ name: value.name });
                toast({ title: 'Profile updated' });
            } catch (err) {
                toastAuthError(err, 'Update failed');
            }
        },
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Account info</CardTitle>
                <CardDescription>Update your display name.</CardDescription>
            </CardHeader>
            <CardContent>
                <form
                    onSubmit={(event) => {
                        event.preventDefault();
                        void form.handleSubmit();
                    }}
                    className="space-y-4"
                >
                    <form.Field
                        name="name"
                        children={(field) => (
                            <div className="space-y-1.5">
                                <Label htmlFor={field.name}>Name</Label>
                                <Input
                                    id={field.name}
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                    placeholder="Your name"
                                />
                            </div>
                        )}
                    />
                    <div className="space-y-1.5">
                        <Label>Email</Label>
                        <Input value={session.user.email ?? '—'} disabled />
                    </div>
                    <form.Subscribe
                        selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
                        children={({ canSubmit, isSubmitting }) => (
                            <Button
                                type="submit"
                                size="sm"
                                disabled={updateUserMutation.isPending || isSubmitting || !canSubmit}
                            >
                                {(updateUserMutation.isPending || isSubmitting) && (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                )}
                                Save changes
                            </Button>
                        )}
                    />
                </form>
            </CardContent>
        </Card>
    );
}

type TwoFAStep = 'idle' | 'qr' | 'verify' | 'backup';

const passwordOnlySchema = z.object({
    password: z.string().min(1, 'Password is required'),
});

const totpCodeSchema = z.object({
    code: z.string().regex(/^\d{6}$/, 'Enter the 6-digit code'),
});

function TwoFactorCard({ session }: { session: ClientSession }) {
    const isEnabled = session.user.twoFactorEnabled ?? false;
    const [step, setStep] = useState<TwoFAStep>('idle');
    const [totpUri, setTotpUri] = useState('');
    const [backupCodes, setBackupCodes] = useState<string[]>([]);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
    const { variants } = useMotion();

    const { enableMutation, verifyEnableMutation, disableMutation } = useTwoFactorManagement();

    const enableForm = useForm({
        defaultValues: { password: '' },
        validators: { onChange: passwordOnlySchema },
        onSubmit: async ({ value }) => {
            try {
                const data = await enableMutation.mutateAsync({ password: value.password });
                setTotpUri(data.totpURI);
                setStep('qr');
                enableForm.reset();
            } catch (err) {
                toastAuthError(err, 'Failed to enable 2FA');
            }
        },
    });

    const verifyForm = useForm({
        defaultValues: { code: '' },
        validators: { onChange: totpCodeSchema },
        onSubmit: async ({ value }) => {
            try {
                const data = await verifyEnableMutation.mutateAsync({ code: value.code });
                setBackupCodes(data?.backupCodes ?? []);
                setStep('backup');
                verifyForm.reset();
            } catch (err) {
                toastAuthError(err, 'Verification failed');
                verifyForm.setFieldValue('code', '');
            }
        },
    });

    const disableForm = useForm({
        defaultValues: { password: '' },
        validators: { onChange: passwordOnlySchema },
        onSubmit: async ({ value }) => {
            try {
                await disableMutation.mutateAsync({ password: value.password });
                toast({ title: '2FA disabled' });
                setStep('idle');
                disableForm.reset();
            } catch (err) {
                toastAuthError(err, 'Failed to disable 2FA');
            }
        },
    });

    const copyBackupCode = (code: string, index: number) => {
        navigator.clipboard.writeText(code);
        setCopiedIndex(index);
        setTimeout(() => setCopiedIndex(null), 2000);
    };

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center justify-between">
                    <div>
                        <CardTitle className="text-base">Two-Factor Authentication</CardTitle>
                        <CardDescription>Add an extra layer of security with TOTP.</CardDescription>
                    </div>
                    <Badge variant={isEnabled ? 'default' : 'secondary'}>{isEnabled ? 'Enabled' : 'Disabled'}</Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                {step === 'idle' && !isEnabled && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void enableForm.handleSubmit();
                        }}
                        className="space-y-3"
                    >
                        <p className="text-sm text-muted-foreground">
                            Enable 2FA to require an authenticator app code at every sign-in.
                        </p>
                        <enableForm.Field
                            name="password"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Confirm password</Label>
                                    <Input
                                        id={field.name}
                                        type="password"
                                        placeholder="Your current password"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        required
                                    />
                                </div>
                            )}
                        />
                        <Button type="submit" size="sm" className="gap-2" disabled={enableMutation.isPending}>
                            {enableMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <ShieldCheck className="h-4 w-4" />
                            )}
                            Enable 2FA
                        </Button>
                    </form>
                )}

                {step === 'qr' && (
                    <motion.div {...(variants.qrReveal as MotionProps)} className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.).
                        </p>
                        <div className="flex justify-center rounded-lg border bg-white p-4">
                            <QRCodeSVG value={totpUri} size={180} />
                        </div>
                        <form
                            onSubmit={(event) => {
                                event.preventDefault();
                                void verifyForm.handleSubmit();
                            }}
                            className="space-y-3"
                        >
                            <verifyForm.Field
                                name="code"
                                children={(field) => (
                                    <div className="space-y-1.5">
                                        <Label htmlFor={field.name}>Verification code</Label>
                                        <Input
                                            id={field.name}
                                            type="text"
                                            inputMode="numeric"
                                            placeholder="123456"
                                            maxLength={6}
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(e) =>
                                                field.handleChange(e.target.value.replace(/\D/g, '').slice(0, 6))
                                            }
                                            className="text-center text-lg tracking-widest"
                                            required
                                        />
                                    </div>
                                )}
                            />
                            <verifyForm.Subscribe
                                selector={(state) => ({ canSubmit: state.canSubmit })}
                                children={({ canSubmit }) => (
                                    <Button
                                        type="submit"
                                        size="sm"
                                        disabled={verifyEnableMutation.isPending || !canSubmit}
                                    >
                                        {verifyEnableMutation.isPending && (
                                            <Loader2 className="h-4 w-4 animate-spin" />
                                        )}
                                        Verify & activate
                                    </Button>
                                )}
                            />
                        </form>
                    </motion.div>
                )}

                {step === 'backup' && (
                    <motion.div {...(variants.scaleReveal as MotionProps)} className="space-y-4">
                        <div className="rounded-lg bg-muted p-3">
                            <p className="text-sm font-medium">2FA is now active! 🎉</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                                Save these backup codes somewhere safe. Each can be used once.
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                            {backupCodes.map((bc, i) => (
                                <button
                                    key={bc}
                                    type="button"
                                    onClick={() => copyBackupCode(bc, i)}
                                    className="flex items-center justify-between rounded-md border bg-muted/50 px-3 py-2 font-mono text-xs hover:bg-muted"
                                >
                                    {bc}
                                    {copiedIndex === i ? (
                                        <Check className="h-3 w-3 text-green-500" />
                                    ) : (
                                        <Copy className="h-3 w-3 text-muted-foreground" />
                                    )}
                                </button>
                            ))}
                        </div>
                        <Button size="sm" onClick={() => setStep('idle')}>
                            Done
                        </Button>
                    </motion.div>
                )}

                {isEnabled && step === 'idle' && (
                    <form
                        onSubmit={(event) => {
                            event.preventDefault();
                            void disableForm.handleSubmit();
                        }}
                        className="space-y-3"
                    >
                        <p className="text-sm text-muted-foreground">
                            2FA is active. You'll be required to enter a code from your authenticator app at sign-in.
                        </p>
                        <Separator />
                        <p className="text-sm font-medium text-destructive">Disable 2FA</p>
                        <div className="flex gap-2">
                            <disableForm.Field
                                name="password"
                                children={(field) => (
                                    <Input
                                        type="password"
                                        placeholder="Confirm password"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        className="max-w-xs"
                                    />
                                )}
                            />
                            <Button type="submit" variant="destructive" size="sm" disabled={disableMutation.isPending}>
                                {disableMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <ShieldOff className="h-4 w-4" />
                                )}
                                Disable
                            </Button>
                        </div>
                    </form>
                )}
            </CardContent>
        </Card>
    );
}

function SignOutCard() {
    const { signOut, revokeOtherSessions, isSigningOut, isRevoking } = useSessionActions();

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Sign out</CardTitle>
                <CardDescription>End your current session or revoke all other active sessions.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
                <Button variant="outline" className="gap-2" onClick={revokeOtherSessions} disabled={isRevoking}>
                    <LogOut className="h-4 w-4" />
                    Revoke other sessions
                </Button>
                <Button variant="destructive" className="gap-2" onClick={signOut} disabled={isSigningOut}>
                    <LogOut className="h-4 w-4" />
                    Sign out
                </Button>
            </CardContent>
        </Card>
    );
}
