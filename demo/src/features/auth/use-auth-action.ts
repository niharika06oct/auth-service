import { useState } from 'react';
import { toast } from '@/hooks/use-toast';

type AuthResult = {
    error?: { message?: string } | null;
};

export interface AuthActionState {
    loading: boolean;
}

interface RunOptions<T extends AuthResult> {
    errorTitle: string;
    successTitle?: string;
    successDescription?: string;
    silentSuccess?: boolean;
    onError?: (result: T) => boolean | void;
    onSuccess?: (result: T) => Promise<void> | void;
}

export function useAuthAction() {
    const [loading, setLoading] = useState(false);

    const run = async <T extends AuthResult>(
        action: () => Promise<T>,
        options: RunOptions<T>
    ): Promise<{ ok: boolean; result: T }> => {
        setLoading(true);
        const result = await action();
        setLoading(false);

        if (result.error) {
            const isHandled = options.onError?.(result) === true;
            if (isHandled) {
                return { ok: false, result };
            }
            toast({
                title: options.errorTitle,
                description: result.error.message,
                variant: 'destructive',
            });
            return { ok: false, result };
        }

        if (!options.silentSuccess && options.successTitle) {
            toast({
                title: options.successTitle,
                description: options.successDescription,
            });
        }

        if (options.onSuccess) {
            await options.onSuccess(result);
        }

        return { ok: true, result };
    };

    return {
        loading,
        state: { loading } satisfies AuthActionState,
        run,
    };
}
