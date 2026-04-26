import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { invalidateSessionCache } from '@/lib/server-session';
import { toast } from '@/hooks/use-toast';
import { runAuthCall, toastAuthError } from './auth-mutation';

export function useSessionActions() {
    const router = useRouter();

    const signOutMutation = useMutation({
        mutationFn: () => runAuthCall(() => authClient.signOut()),
    });

    const revokeMutation = useMutation({
        mutationFn: () => runAuthCall(() => authClient.revokeOtherSessions()),
    });

    const signOut = async () => {
        try {
            await signOutMutation.mutateAsync();
            invalidateSessionCache();
            await router.invalidate();
            await router.navigate({ to: '/login' });
        } catch (err) {
            toastAuthError(err, 'Sign out failed');
        }
    };

    const revokeOtherSessions = async () => {
        try {
            await revokeMutation.mutateAsync();
            toast({ title: 'All other sessions revoked' });
        } catch (err) {
            toastAuthError(err, 'Failed');
        }
    };

    return {
        signOut,
        revokeOtherSessions,
        isSigningOut: signOutMutation.isPending,
        isRevoking: revokeMutation.isPending,
    };
}
