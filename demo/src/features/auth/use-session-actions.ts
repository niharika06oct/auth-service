import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { useAuthAction } from './use-auth-action';

export function useSessionActions() {
    const router = useRouter();
    const signOutAction = useAuthAction();
    const revokeAction = useAuthAction();

    const signOut = async () => {
        await signOutAction.run(() => authClient.signOut(), {
            errorTitle: 'Sign out failed',
            silentSuccess: true,
            onSuccess: async () => {
                await router.invalidate();
                await router.navigate({ to: '/login' });
            },
        });
    };

    const revokeOtherSessions = async () => {
        await revokeAction.run(() => authClient.revokeOtherSessions(), {
            errorTitle: 'Failed',
            successTitle: 'All other sessions revoked',
        });
    };

    return {
        signOut,
        revokeOtherSessions,
        isSigningOut: signOutAction.loading,
        isRevoking: revokeAction.loading,
    };
}
