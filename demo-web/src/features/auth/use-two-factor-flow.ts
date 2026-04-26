import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { runAuthCall, toastAuthError } from './auth-mutation';

export function useTwoFactorFlow() {
    const router = useRouter();

    const verifyMutation = useMutation({
        mutationFn: (vars: { code: string }) =>
            runAuthCall(() => authClient.twoFactor.verifyTotp(vars)),
    });

    const verifyCode = async (code: string): Promise<boolean> => {
        if (code.length !== 6) return false;
        try {
            await verifyMutation.mutateAsync({ code });
            toast({ title: 'Signed in!' });
            await router.navigate({ to: '/dashboard' });
            return true;
        } catch (err) {
            toastAuthError(err, '2FA failed');
            return false;
        }
    };

    return {
        verifyCode,
        loading: verifyMutation.isPending,
    };
}

/**
 * 2FA management mutations used on the profile page: enable (returns totpURI),
 * verify-during-enable (returns backupCodes), and disable.
 */
export function useTwoFactorManagement() {
    const enableMutation = useMutation({
        mutationFn: (vars: { password: string }) =>
            runAuthCall<{ totpURI: string }>(() => authClient.twoFactor.enable(vars)),
    });

    const verifyEnableMutation = useMutation({
        mutationFn: async (vars: { code: string }) => {
            const data = await runAuthCall(() => authClient.twoFactor.verifyTotp(vars));
            return data as unknown as { backupCodes?: string[] } | null;
        },
    });

    const disableMutation = useMutation({
        mutationFn: (vars: { password: string }) =>
            runAuthCall(() => authClient.twoFactor.disable(vars)),
    });

    return {
        enableMutation,
        verifyEnableMutation,
        disableMutation,
    };
}
