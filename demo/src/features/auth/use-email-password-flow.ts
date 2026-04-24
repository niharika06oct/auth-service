import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { AuthActionError, isAuthErrorCode, runAuthCall, toastAuthError } from './auth-mutation';

export type EmailAuthMode = 'signin' | 'signup' | 'reset';

export function useEmailPasswordFlow() {
    const router = useRouter();
    const [mode, setMode] = useState<EmailAuthMode>('signin');
    const [showPassword, setShowPassword] = useState(false);
    const [resetSent, setResetSent] = useState(false);
    const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

    const signInMutation = useMutation({
        mutationFn: (vars: { email: string; password: string }) =>
            runAuthCall(() => authClient.signIn.email(vars)),
    });

    const signUpMutation = useMutation({
        mutationFn: (vars: { email: string; password: string; name: string }) =>
            runAuthCall(() => authClient.signUp.email(vars)),
    });

    const requestResetMutation = useMutation({
        mutationFn: (vars: { email: string }) =>
            runAuthCall(() =>
                authClient.requestPasswordReset({ email: vars.email, redirectTo: '/login' })
            ),
    });

    const resendVerificationMutation = useMutation({
        mutationFn: (vars: { email: string }) =>
            runAuthCall(() =>
                authClient.sendVerificationEmail({ email: vars.email, callbackURL: '/dashboard' })
            ),
    });

    const signIn = async ({ email, password }: { email: string; password: string }) => {
        try {
            await signInMutation.mutateAsync({ email, password });
            await router.navigate({ to: '/dashboard' });
        } catch (err) {
            if (isAuthErrorCode(err, 'EMAIL_NOT_VERIFIED')) {
                setVerificationEmail(email);
                return;
            }
            if (isAuthErrorCode(err, 'INVALID_EMAIL_OR_PASSWORD')) {
                try {
                    await signUpMutation.mutateAsync({
                        email,
                        password,
                        name: email.split('@')[0],
                    });
                    toast({
                        title: 'Account created',
                        description: 'Check your email to verify your address before signing in.',
                    });
                    setVerificationEmail(email);
                    return;
                } catch (signUpErr) {
                    if (isAuthErrorCode(signUpErr, 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL')) {
                        toastAuthError(new AuthActionError('Invalid email or password'), 'Sign in failed');
                        return;
                    }
                    toastAuthError(signUpErr, 'Sign in failed');
                    return;
                }
            }
            toastAuthError(err, 'Sign in failed');
        }
    };

    const signUp = async ({ email, password, name }: { email: string; password: string; name: string }) => {
        try {
            await signUpMutation.mutateAsync({ email, password, name });
            toast({ title: 'Account created!', description: 'Check your email to verify your address.' });
            setVerificationEmail(email);
        } catch (err) {
            toastAuthError(err, 'Sign up failed');
        }
    };

    const requestReset = async ({ email }: { email: string }) => {
        try {
            await requestResetMutation.mutateAsync({ email });
            setResetSent(true);
        } catch (err) {
            toastAuthError(err, 'Reset failed');
        }
    };

    const resendVerification = async () => {
        if (!verificationEmail) return;
        try {
            await resendVerificationMutation.mutateAsync({ email: verificationEmail });
            toast({ title: 'Email sent', description: 'Check your inbox for a new verification link.' });
        } catch (err) {
            toastAuthError(err, 'Could not resend');
        }
    };

    const loading =
        signInMutation.isPending || signUpMutation.isPending || requestResetMutation.isPending;

    return {
        mode,
        setMode,
        showPassword,
        setShowPassword,
        resetSent,
        setResetSent,
        verificationEmail,
        setVerificationEmail,
        signIn,
        signUp,
        requestReset,
        resendVerification,
        loading,
        resending: resendVerificationMutation.isPending,
    };
}
