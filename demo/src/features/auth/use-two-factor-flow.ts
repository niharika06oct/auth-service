import { useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { useAuthAction } from './use-auth-action';

export function useTwoFactorFlow() {
    const router = useRouter();
    const [code, setCode] = useState('');
    const verifyAction = useAuthAction();

    const verifyCode = async () => {
        if (code.length !== 6) return false;

        const { ok } = await verifyAction.run(
            () =>
                authClient.twoFactor.verifyTotp({
                    code,
                }),
            {
                errorTitle: '2FA failed',
                silentSuccess: true,
                onError: () => {
                    setCode('');
                    return false;
                },
            }
        );

        if (!ok) return false;
        toast({ title: 'Signed in!' });
        await router.navigate({ to: '/dashboard' });
        return true;
    };

    return {
        code,
        setCode,
        verifyCode,
        loading: verifyAction.loading,
    };
}
