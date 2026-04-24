import { toast } from '@/hooks/use-toast';

export class AuthActionError extends Error {
    code?: string;
    constructor(message: string, code?: string) {
        super(message);
        this.name = 'AuthActionError';
        this.code = code;
    }
}

type BetterAuthResult<T> = {
    data?: T | null;
    error?: { message?: string; code?: string } | null;
};

export async function runAuthCall<T>(call: () => Promise<BetterAuthResult<T>>): Promise<T> {
    const result = await call();
    if (result.error) {
        throw new AuthActionError(result.error.message ?? 'Something went wrong', result.error.code);
    }
    return (result.data ?? (undefined as unknown)) as T;
}

export function isAuthErrorCode(error: unknown, code: string): boolean {
    return error instanceof AuthActionError && error.code === code;
}

export function toastAuthError(error: unknown, title: string) {
    const description = error instanceof Error ? error.message : String(error);
    toast({ title, description, variant: 'destructive' });
}
