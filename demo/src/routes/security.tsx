import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { motion, type MotionProps } from 'motion/react';
import { useForm } from '@tanstack/react-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import { Shield, Key, AlertTriangle, Monitor, Trash2 } from 'lucide-react';
import { authClient } from '@/lib/auth-client';
import { getSessionServerFn } from '@/lib/server-session';
import { runAuthCall, toastAuthError } from '@/features/auth/auth-mutation';
import { PASSWORD_RULES, isPasswordValid } from '@/features/auth/constants';
import { toast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useMotion } from '@/lib/motion-provider';

export const Route = createFileRoute('/security')({
    beforeLoad: async ({ context }) => {
        const session = context.serverSession ?? (await getSessionServerFn());
        if (!session) throw redirect({ to: '/login' });
    },
    loader: async ({ context }) => ({ serverSession: context.serverSession ?? (await getSessionServerFn()) }),
    component: SecurityPage,
});

function SecurityPage() {
    const { variants } = useMotion();

    return (
        <TooltipProvider>
            <div className="space-y-8 max-w-2xl mx-auto">
                <motion.div {...(variants.fadeInDown as MotionProps)}>
                    <h1 className="text-2xl font-bold flex items-center gap-2">
                        <Shield className="h-6 w-6 text-primary" />
                        Security Center
                    </h1>
                    <p className="text-muted-foreground mt-1">
                        Manage your password, active sessions, and account settings.
                    </p>
                </motion.div>

                <motion.div {...(variants.cardContainer as MotionProps)} className="space-y-6">
                    <motion.div {...(variants.cardItem as MotionProps)}>
                        <ChangePasswordCard />
                    </motion.div>
                    <motion.div {...(variants.cardItem as MotionProps)}>
                        <ActiveSessionsCard />
                    </motion.div>
                    <motion.div {...(variants.cardItem as MotionProps)}>
                        <DangerZoneCard />
                    </motion.div>
                </motion.div>
            </div>
        </TooltipProvider>
    );
}

const changePasswordSchema = z
    .object({
        currentPassword: z.string().min(1, 'Current password is required'),
        newPassword: z.string().refine(isPasswordValid, 'Password does not meet requirements'),
        confirmPassword: z.string(),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        message: 'Passwords do not match',
        path: ['confirmPassword'],
    });

function ChangePasswordCard() {
    const changePasswordMutation = useMutation({
        mutationFn: (vars: { currentPassword: string; newPassword: string }) =>
            runAuthCall(() =>
                authClient.changePassword({ ...vars, revokeOtherSessions: false })
            ),
    });

    const form = useForm({
        defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
        validators: { onChange: changePasswordSchema },
        onSubmit: async ({ value }) => {
            try {
                await changePasswordMutation.mutateAsync({
                    currentPassword: value.currentPassword,
                    newPassword: value.newPassword,
                });
                toast({ title: 'Password updated', description: 'Your password has been changed successfully.' });
                form.reset();
            } catch (err) {
                toastAuthError(err, 'Password change failed');
            }
        },
    });

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Key className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Change Password</CardTitle>
                </div>
                <CardDescription>Choose a strong password with at least 12 characters.</CardDescription>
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
                        name="currentPassword"
                        children={(field) => (
                            <div className="space-y-1.5">
                                <Label htmlFor={field.name}>Current password</Label>
                                <Input
                                    id={field.name}
                                    type="password"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(e) => field.handleChange(e.target.value)}
                                    placeholder="••••••••"
                                    required
                                />
                            </div>
                        )}
                    />

                    <form.Field
                        name="newPassword"
                        children={(field) => {
                            const passedRules = PASSWORD_RULES.filter((r) => r.test(field.state.value)).length;
                            const strength = PASSWORD_RULES.length > 0 ? Math.round((passedRules / PASSWORD_RULES.length) * 100) : 0;
                            const strengthLabel =
                                strength === 0
                                    ? ''
                                    : strength < 40
                                      ? 'Weak'
                                      : strength < 80
                                        ? 'Fair'
                                        : strength < 100
                                          ? 'Good'
                                          : 'Strong';
                            return (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>New password</Label>
                                    <Input
                                        id={field.name}
                                        type="password"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        placeholder="••••••••"
                                        required
                                    />
                                    {field.state.value.length > 0 && (
                                        <div className="space-y-1 pt-1">
                                            <div className="flex items-center justify-between">
                                                <Progress value={strength} className="h-1.5 flex-1" />
                                                <span className="ml-3 text-xs text-muted-foreground w-12 text-right">
                                                    {strengthLabel}
                                                </span>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        }}
                    />

                    <form.Field
                        name="confirmPassword"
                        children={(field) => {
                            const mismatchError = field.state.meta.errors.find(
                                (err) => typeof err === 'object' && err && 'message' in err && (err as { message?: string }).message === 'Passwords do not match'
                            );
                            const showMismatch = field.state.value.length > 0 && Boolean(mismatchError);
                            return (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Confirm new password</Label>
                                    <Input
                                        id={field.name}
                                        type="password"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(e) => field.handleChange(e.target.value)}
                                        placeholder="••••••••"
                                        required
                                        className={showMismatch ? 'border-destructive focus-visible:ring-destructive' : ''}
                                    />
                                    {showMismatch && <p className="text-xs text-destructive">Passwords do not match.</p>}
                                </div>
                            );
                        }}
                    />

                    <form.Subscribe
                        selector={(state) => ({ canSubmit: state.canSubmit })}
                        children={({ canSubmit }) => (
                            <Button type="submit" size="sm" disabled={!canSubmit || changePasswordMutation.isPending}>
                                {changePasswordMutation.isPending ? 'Updating…' : 'Update password'}
                            </Button>
                        )}
                    />
                </form>
            </CardContent>
        </Card>
    );
}

type SessionInfo = {
    id: string;
    token: string;
    ipAddress?: string | null;
    userAgent?: string | null;
    createdAt: string | Date;
};

const SESSIONS_QUERY_KEY = ['auth', 'sessions'] as const;

function ActiveSessionsCard() {
    const { data: currentSession } = authClient.useSession();
    const queryClient = useQueryClient();

    const sessionsQuery = useQuery({
        queryKey: SESSIONS_QUERY_KEY,
        queryFn: () => runAuthCall<SessionInfo[]>(() => authClient.listSessions()),
    });

    const revokeMutation = useMutation({
        mutationFn: (token: string) => runAuthCall(() => authClient.revokeSession({ token })),
        onSuccess: () => {
            toast({ title: 'Session revoked' });
            queryClient.invalidateQueries({ queryKey: SESSIONS_QUERY_KEY });
        },
        onError: (err) => toastAuthError(err, 'Could not revoke session'),
    });

    const currentToken = (currentSession as { session?: { token?: string } } | null)?.session?.token;
    const sessions = sessionsQuery.data?.map((s) => ({
        ...s,
        isCurrent: currentToken ? s.token === currentToken : false,
    }));

    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-2">
                    <Monitor className="h-4 w-4 text-primary" />
                    <CardTitle className="text-base">Active Sessions</CardTitle>
                </div>
                <CardDescription>Devices that are currently signed in to your account.</CardDescription>
            </CardHeader>
            <CardContent>
                {sessionsQuery.isPending ? (
                    <div className="space-y-3">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="flex items-center justify-between gap-4">
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-3.5 w-32" />
                                    <Skeleton className="h-3 w-48" />
                                </div>
                                <Skeleton className="h-7 w-16 rounded-md" />
                            </div>
                        ))}
                    </div>
                ) : !sessions || sessions.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No active sessions found.</p>
                ) : (
                    <ScrollArea className="h-72">
                        <div className="space-y-3 pr-3">
                            {sessions.map((session) => (
                                <div
                                    key={session.id}
                                    className="flex items-start justify-between gap-3 rounded-lg border p-3"
                                >
                                    <div className="min-w-0 flex-1 space-y-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-medium">
                                                {session.ipAddress ?? 'Unknown IP'}
                                            </span>
                                            {session.isCurrent && (
                                                <Badge variant="secondary" className="text-xs py-0">
                                                    Current
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            {session.createdAt
                                                ? new Date(session.createdAt).toLocaleDateString('en-IN', {
                                                      day: 'numeric',
                                                      month: 'short',
                                                      year: 'numeric',
                                                  })
                                                : '—'}
                                        </p>
                                        {session.userAgent && (
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <p className="max-w-[280px] truncate text-xs text-muted-foreground cursor-default">
                                                        {session.userAgent}
                                                    </p>
                                                </TooltipTrigger>
                                                <TooltipContent side="bottom" className="max-w-xs break-all">
                                                    {session.userAgent}
                                                </TooltipContent>
                                            </Tooltip>
                                        )}
                                    </div>
                                    {!session.isCurrent && (
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            className="shrink-0 text-destructive hover:text-destructive"
                                            onClick={() => revokeMutation.mutate(session.token)}
                                            disabled={revokeMutation.isPending}
                                        >
                                            Revoke
                                        </Button>
                                    )}
                                </div>
                            ))}
                        </div>
                    </ScrollArea>
                )}
            </CardContent>
        </Card>
    );
}

function DangerZoneCard() {
    const [confirmed, setConfirmed] = useState(false);
    const navigate = useNavigate();

    const deleteAccountMutation = useMutation({
        mutationFn: () => runAuthCall(() => authClient.deleteUser()),
        onSuccess: async () => {
            toast({ title: 'Account deleted' });
            await navigate({ to: '/login' });
        },
        onError: (err) => toastAuthError(err, 'Could not delete account'),
    });

    return (
        <Card className="border-destructive/40">
            <CardHeader>
                <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                    <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
                </div>
                <CardDescription>Permanently delete your account and all associated data.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                    <Switch id="delete-confirm" checked={confirmed} onCheckedChange={setConfirmed} />
                    <Label htmlFor="delete-confirm" className="cursor-pointer text-sm">
                        I understand this will permanently delete my account
                    </Label>
                </div>

                <AlertDialog>
                    <AlertDialogTrigger asChild>
                        <Button variant="destructive" size="sm" disabled={!confirmed} className="gap-2">
                            <Trash2 className="h-4 w-4" />
                            Delete account
                        </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                        <AlertDialogHeader>
                            <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                            <AlertDialogDescription>
                                This action cannot be undone. Your account, session data, and all associated records
                                will be permanently deleted from the system.
                            </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction
                                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                onClick={() => deleteAccountMutation.mutate()}
                                disabled={deleteAccountMutation.isPending}
                            >
                                {deleteAccountMutation.isPending ? 'Deleting…' : 'Yes, delete my account'}
                            </AlertDialogAction>
                        </AlertDialogFooter>
                    </AlertDialogContent>
                </AlertDialog>
            </CardContent>
        </Card>
    );
}
