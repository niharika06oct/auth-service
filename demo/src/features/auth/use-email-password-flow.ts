import { useMemo, useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { isPasswordValid } from './constants';
import { useAuthAction } from './use-auth-action';

export type EmailAuthMode = 'signin' | 'signup' | 'reset';

type AuthErrorLike = { message?: string; code?: string } | null | undefined;

function getErrorCode(error: AuthErrorLike): string | undefined {
    return typeof error?.code === 'string' ? error.code : undefined;
}

export function useEmailPasswordFlow() {
    const router = useRouter();
    const [mode, setMode] = useState<EmailAuthMode>('signin');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [resetSent, setResetSent] = useState(false);
    const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

    const primaryAction = useAuthAction();
    const resendAction = useAuthAction();

    const passwordValid = useMemo(() => isPasswordValid(password), [password]);

    const handleResendVerification = async () => {
        if (!verificationEmail) return;
        await resendAction.run(
            () =>
                authClient.sendVerificationEmail({
                    email: verificationEmail,
                    callbackURL: '/dashboard',
                }),
            {
                errorTitle: 'Could not resend',
                successTitle: 'Email sent',
                successDescription: 'Check your inbox for a new verification link.',
            }
        );
    };

    const handleSignIn = async () => {
        const { result } = await primaryAction.run(
            () =>
                authClient.signIn.email({
                    email,
                    password,
                }),
            {
                errorTitle: 'Sign in failed',
                silentSuccess: true,
                onError: ({ error }) => {
                    const code = getErrorCode(error);
                    if (code === 'EMAIL_NOT_VERIFIED') {
                        setVerificationEmail(email);
                        return true;
                    }
                    return false;
                },
            }
        );

        const code = getErrorCode(result.error);
        if (code === 'INVALID_EMAIL_OR_PASSWORD') {
            const signUpResult = await primaryAction.run(
                () =>
                    authClient.signUp.email({
                        email,
                        password,
                        name: email.split('@')[0],
                    }),
                {
                    errorTitle: 'Sign in failed',
                    silentSuccess: true,
                    onError: ({ error }) => {
                        if (getErrorCode(error) === 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL') {
                            toast({
                                title: 'Sign in failed',
                                description: 'Invalid email or password',
                                variant: 'destructive',
                            });
                            return true;
                        }
                        return false;
                    },
                }
            );

            if (!signUpResult.ok) return;

            toast({
                title: 'Account created',
                description: 'Check your email to verify your address before signing in.',
            });
            setVerificationEmail(email);
            return;
        }

        if (!result.error) {
            await router.navigate({ to: '/dashboard' });
        }
    };

    const handleSignUp = async () => {
        if (!passwordValid) {
            toast({
                title: 'Weak password',
                description: 'Please meet all password requirements before continuing.',
                variant: 'destructive',
            });
            return;
        }

        const { ok } = await primaryAction.run(
            () =>
                authClient.signUp.email({
                    email,
                    password,
                    name,
                }),
            {
                errorTitle: 'Sign up failed',
                silentSuccess: true,
            }
        );

        if (!ok) return;
        toast({ title: 'Account created!', description: 'Check your email to verify your address.' });
        setVerificationEmail(email);
    };

    const handleReset = async () => {
        const { ok } = await primaryAction.run(
            () =>
                authClient.requestPasswordReset({
                    email,
                    redirectTo: '/login',
                }),
            {
                errorTitle: 'Reset failed',
                silentSuccess: true,
            }
        );

        if (ok) {
            setResetSent(true);
        }
    };

    return {
        mode,
        setMode,
        email,
        setEmail,
        password,
        setPassword,
        name,
        setName,
        showPassword,
        setShowPassword,
        resetSent,
        setResetSent,
        verificationEmail,
        setVerificationEmail,
        passwordValid,
        loading: primaryAction.loading,
        resending: resendAction.loading,
        handleSignIn,
        handleSignUp,
        handleReset,
        handleResendVerification,
    };
}
