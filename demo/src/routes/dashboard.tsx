import { createFileRoute, redirect, Link } from '@tanstack/react-router';
import { motion } from 'motion/react';
import { User, Shield, Building2, Clock, Key, LogOut, ChevronRight } from 'lucide-react';
import { authClient, type Session } from '@/lib/auth-client';
import { getSessionServerFn } from '@/lib/server-session';
import { useSessionActions } from '@/features/auth/use-session-actions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';

export const Route = createFileRoute('/dashboard')({
    beforeLoad: async ({ context }) => {
        const session = context.serverSession ?? (await getSessionServerFn());
        if (!session) throw redirect({ to: '/login' });
    },
    loader: async ({ context }) => ({ serverSession: context.serverSession ?? (await getSessionServerFn()) }),
    component: DashboardPage,
});

const containerVariants = {
    hidden: {},
    visible: { transition: { staggerChildren: 0.08 } },
};

const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
};

function DashboardPage() {
    const { serverSession } = Route.useLoaderData();
    const { data: liveSession } = authClient.useSession();
    const { data: orgs } = authClient.useListOrganizations();
    const { signOut, revokeOtherSessions, isSigningOut, isRevoking } = useSessionActions();

    // Use the live client session once available, fall back to the server-fetched
    // session so there's no pending flash on first render. The server session has
    // the same runtime shape so the cast is safe.
    const session: Session | null = liveSession ?? (serverSession as unknown as Session);

    if (!session) return null;

    const user = session.user;
    const userWithRole = user as typeof user & { role?: string | null };
    const expiresAt = session.session.expiresAt
        ? new Date(session.session.expiresAt).toLocaleDateString('en-IN', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : '—';

    return (
        <div className="space-y-8">
            <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4 }}
                className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
            >
                <div>
                    <h1 className="text-2xl font-bold">Dashboard</h1>
                    <p className="text-muted-foreground">
                        Welcome back, <strong>{user.name || user.email || 'user'}</strong>
                    </p>
                </div>
                <Button variant="outline" onClick={signOut} disabled={isSigningOut} className="w-fit gap-2">
                    <LogOut className="h-4 w-4" />
                    Sign out
                </Button>
            </motion.div>

            <motion.div
                variants={containerVariants}
                initial="hidden"
                animate="visible"
                className="grid gap-6 md:grid-cols-2"
            >
                {/* User info */}
                <motion.div variants={cardVariants}>
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <User className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base">User</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <InfoRow label="ID" value={<code className="text-xs break-all">{user.id}</code>} />
                            <InfoRow label="Name" value={user.name || '—'} />
                            <InfoRow
                                label="Email"
                                value={
                                    <span className="flex items-center gap-2">
                                        {user.email || '—'}
                                        {user.emailVerified && (
                                            <Badge variant="secondary" className="text-xs">
                                                Verified
                                            </Badge>
                                        )}
                                    </span>
                                }
                            />
                            <InfoRow
                                label="Role"
                                value={<Badge variant="outline">{userWithRole.role ?? 'user'}</Badge>}
                            />
                            <InfoRow
                                label="2FA"
                                value={
                                    <Badge variant={user.twoFactorEnabled ? 'default' : 'secondary'}>
                                        {user.twoFactorEnabled ? 'Enabled' : 'Disabled'}
                                    </Badge>
                                }
                            />
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Session info */}
                <motion.div variants={cardVariants}>
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Key className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base">Session</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            <InfoRow
                                label="Session ID"
                                value={<code className="text-xs break-all">{session.session.id}</code>}
                            />
                            <InfoRow label="IP Address" value={session.session.ipAddress ?? '—'} />
                            <InfoRow
                                label="User Agent"
                                value={
                                    <span className="text-xs text-muted-foreground truncate block max-w-[200px]">
                                        {session.session.userAgent ?? '—'}
                                    </span>
                                }
                            />
                            <InfoRow
                                label="Expires"
                                value={
                                    <span className="flex items-center gap-1.5">
                                        <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                                        {expiresAt}
                                    </span>
                                }
                            />
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Organisations */}
                <motion.div variants={cardVariants} className="md:col-span-2">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Building2 className="h-4 w-4 text-primary" />
                                    <CardTitle className="text-base">Organisations</CardTitle>
                                </div>
                                <CardDescription className="text-xs">
                                    {orgs?.length ?? 0} membership{orgs?.length !== 1 ? 's' : ''}
                                </CardDescription>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {!orgs || orgs.length === 0 ? (
                                <p className="py-4 text-center text-sm text-muted-foreground">
                                    No organisation memberships yet. Sign in from a tenant host to auto-bind.
                                </p>
                            ) : (
                                <div className="space-y-2">
                                    {orgs.map((org, i) => (
                                        <motion.div
                                            key={org.id}
                                            initial={{ opacity: 0, x: -12 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: i * 0.06, duration: 0.3 }}
                                            className="flex items-center justify-between rounded-lg border p-3"
                                        >
                                            <div>
                                                <p className="font-medium text-sm">{org.name}</p>
                                                <p className="text-xs text-muted-foreground">{org.slug}</p>
                                            </div>
                                            <Badge variant="outline">
                                                {(org as { members?: Array<{ role?: string }> }).members?.[0]?.role ??
                                                    'member'}
                                            </Badge>
                                        </motion.div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </motion.div>

                {/* Actions */}
                <motion.div variants={cardVariants} className="md:col-span-2">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center gap-2">
                                <Shield className="h-4 w-4 text-primary" />
                                <CardTitle className="text-base">Security actions</CardTitle>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-2">
                            <div className="flex flex-col gap-2 sm:flex-row">
                                <Button asChild variant="outline" className="gap-2">
                                    <Link to="/profile">
                                        Manage 2FA & profile
                                        <ChevronRight className="h-4 w-4" />
                                    </Link>
                                </Button>
                                <Button
                                    variant="outline"
                                    className="gap-2"
                                    onClick={revokeOtherSessions}
                                    disabled={isRevoking}
                                >
                                    <LogOut className="h-4 w-4" />
                                    Revoke other sessions
                                </Button>
                                <Button
                                    variant="destructive"
                                    className="gap-2"
                                    onClick={signOut}
                                    disabled={isSigningOut}
                                >
                                    <LogOut className="h-4 w-4" />
                                    Sign out
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </motion.div>
            </motion.div>
        </div>
    );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div>
            <div className="flex items-start justify-between gap-4">
                <span className="shrink-0 text-xs text-muted-foreground">{label}</span>
                <span className="text-sm text-right">{value}</span>
            </div>
            <Separator className="mt-2" />
        </div>
    );
}
