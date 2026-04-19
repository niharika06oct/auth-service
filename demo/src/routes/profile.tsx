import { createFileRoute, redirect } from '@tanstack/react-router';
import { useState } from 'react';
import { motion } from 'motion/react';
import { QRCodeSVG } from 'qrcode.react';
import { Loader2, ShieldCheck, ShieldOff, Copy, Check, LogOut } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { useSessionActions } from '@/features/auth/use-session-actions';
import { getSessionServerFn } from '@/lib/server-session';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { toast } from '@/hooks/use-toast';

export const Route = createFileRoute('/profile')({
    beforeLoad: async () => {
        const session = await getSessionServerFn();
        if (!session) throw redirect({ to: '/login' });
    },
    component: ProfilePage,
});

const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

function ProfilePage() {
    const { data: session, isPending } = authClient.useSession();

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
            <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                <h1 className="text-2xl font-bold">Profile</h1>
                <p className="text-muted-foreground">Manage your account and security settings.</p>
            </motion.div>

            <motion.div
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.1 } } }}
                className="space-y-6"
            >
                <motion.div variants={cardVariants}>
                    <UserInfoCard session={session} />
                </motion.div>

                <motion.div variants={cardVariants}>
                    <TwoFactorCard session={session} />
                </motion.div>

                <motion.div variants={cardVariants}>
                    <SignOutCard />
                </motion.div>
            </motion.div>
        </div>
    );
}

function UserInfoCard({ session }: { session: NonNullable<ReturnType<typeof authClient.useSession>['data']> }) {
    const [name, setName] = useState(session.user.name ?? '');
    const [saving, setSaving] = useState(false);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        const { error } = await authClient.updateUser({ name });
        setSaving(false);
        if (error) {
            toast({ title: 'Update failed', description: error.message, variant: 'destructive' });
        } else {
            toast({ title: 'Profile updated' });
        }
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle className="text-base">Account info</CardTitle>
                <CardDescription>Update your display name.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSave} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="profile-name">Name</Label>
                        <Input
                            id="profile-name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Email</Label>
                        <Input value={session.user.email ?? '—'} disabled />
                    </div>
                    <Button type="submit" size="sm" disabled={saving}>
                        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                        Save changes
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
}

type TwoFAStep = 'idle' | 'qr' | 'verify' | 'backup';

function TwoFactorCard({ session }: { session: NonNullable<ReturnType<typeof authClient.useSession>['data']> }) {
    const isEnabled = session.user.twoFactorEnabled ?? false;
    const [step, setStep] = useState<TwoFAStep>('idle');
    const [totpUri, setTotpUri] = useState('');
    const [backupCodes, setBackupCodes] = useState<string[]>([]);
    const [code, setCode] = useState('');
    const [password, setPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

    const handleEnable = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const { data, error } = await authClient.twoFactor.enable({ password });
        setLoading(false);
        if (error || !data) {
            toast({ title: 'Failed to enable 2FA', description: error?.message, variant: 'destructive' });
        } else {
            setTotpUri(data.totpURI);
            setStep('qr');
        }
    };

    const handleVerifyEnable = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        const { data, error } = await authClient.twoFactor.verifyTotp({ code });
        setLoading(false);
        if (error) {
            toast({ title: 'Verification failed', description: error.message, variant: 'destructive' });
            setCode('');
        } else {
            setBackupCodes((data as { backupCodes?: string[] })?.backupCodes ?? []);
            setStep('backup');
        }
    };

    const handleDisable = async () => {
        if (!password) {
            toast({ title: 'Enter your password to disable 2FA', variant: 'destructive' });
            return;
        }
        setLoading(true);
        const { error } = await authClient.twoFactor.disable({ password });
        setLoading(false);
        if (error) {
            toast({ title: 'Failed to disable 2FA', description: error.message, variant: 'destructive' });
        } else {
            toast({ title: '2FA disabled' });
            setStep('idle');
            setPassword('');
        }
    };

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
                    <form onSubmit={handleEnable} className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            Enable 2FA to require an authenticator app code at every sign-in.
                        </p>
                        <div className="space-y-1.5">
                            <Label htmlFor="2fa-password">Confirm password</Label>
                            <Input
                                id="2fa-password"
                                type="password"
                                placeholder="Your current password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                required
                            />
                        </div>
                        <Button type="submit" size="sm" className="gap-2" disabled={loading}>
                            {loading ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                                <ShieldCheck className="h-4 w-4" />
                            )}
                            Enable 2FA
                        </Button>
                    </form>
                )}

                {step === 'qr' && (
                    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            Scan this QR code with your authenticator app (Google Authenticator, Authy, etc.).
                        </p>
                        <div className="flex justify-center rounded-lg border bg-white p-4">
                            <QRCodeSVG value={totpUri} size={180} />
                        </div>
                        <form onSubmit={handleVerifyEnable} className="space-y-3">
                            <div className="space-y-1.5">
                                <Label htmlFor="2fa-verify-code">Verification code</Label>
                                <Input
                                    id="2fa-verify-code"
                                    type="text"
                                    inputMode="numeric"
                                    placeholder="123456"
                                    maxLength={6}
                                    value={code}
                                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                                    className="text-center text-lg tracking-widest"
                                    required
                                />
                            </div>
                            <Button type="submit" size="sm" disabled={loading || code.length !== 6}>
                                {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                                Verify & activate
                            </Button>
                        </form>
                    </motion.div>
                )}

                {step === 'backup' && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.97 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="space-y-4"
                    >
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
                    <div className="space-y-3">
                        <p className="text-sm text-muted-foreground">
                            2FA is active. You'll be required to enter a code from your authenticator app at sign-in.
                        </p>
                        <Separator />
                        <p className="text-sm font-medium text-destructive">Disable 2FA</p>
                        <div className="flex gap-2">
                            <Input
                                type="password"
                                placeholder="Confirm password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="max-w-xs"
                            />
                            <Button variant="destructive" size="sm" onClick={handleDisable} disabled={loading}>
                                {loading ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                ) : (
                                    <ShieldOff className="h-4 w-4" />
                                )}
                                Disable
                            </Button>
                        </div>
                    </div>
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
