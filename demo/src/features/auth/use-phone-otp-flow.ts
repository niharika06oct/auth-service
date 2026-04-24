import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { runAuthCall, toastAuthError } from './auth-mutation';

export type PhoneOtpStep = 'phone' | 'otp';

function toFullPhone(phone: string) {
    return `+91${phone.replace(/\D/g, '')}`;
}

export function usePhoneOtpFlow() {
    const router = useRouter();
    const [step, setStep] = useState<PhoneOtpStep>('phone');
    const [countdown, setCountdown] = useState(0);

    useEffect(() => {
        if (countdown <= 0) return;
        const timer = setInterval(() => {
            setCountdown((current) => (current <= 1 ? 0 : current - 1));
        }, 1000);
        return () => clearInterval(timer);
    }, [countdown]);

    const startCountdown = () => setCountdown(60);

    const sendOtpMutation = useMutation({
        mutationFn: (vars: { phoneNumber: string }) =>
            runAuthCall(() => authClient.phoneNumber.sendOtp(vars)),
    });

    const verifyOtpMutation = useMutation({
        mutationFn: (vars: { phoneNumber: string; code: string }) =>
            runAuthCall(() => authClient.phoneNumber.verify(vars)),
    });

    const sendOtp = async (phone: string): Promise<boolean> => {
        const digits = phone.replace(/\D/g, '');
        if (digits.length !== 10) {
            toast({
                title: 'Invalid number',
                description: 'Enter a 10-digit Indian mobile number.',
                variant: 'destructive',
            });
            return false;
        }
        try {
            await sendOtpMutation.mutateAsync({ phoneNumber: toFullPhone(phone) });
            setStep('otp');
            startCountdown();
            return true;
        } catch (err) {
            toastAuthError(err, 'Failed to send OTP');
            return false;
        }
    };

    const verifyOtp = async (phone: string, code: string): Promise<boolean> => {
        try {
            await verifyOtpMutation.mutateAsync({ phoneNumber: toFullPhone(phone), code });
            toast({ title: 'Signed in!', description: `Welcome, ${toFullPhone(phone)}` });
            await router.navigate({ to: '/dashboard' });
            return true;
        } catch (err) {
            toastAuthError(err, 'Verification failed');
            return false;
        }
    };

    const resendOtp = async (phone: string): Promise<boolean> => {
        if (countdown > 0) return false;
        try {
            await sendOtpMutation.mutateAsync({ phoneNumber: toFullPhone(phone) });
            startCountdown();
            return true;
        } catch (err) {
            toastAuthError(err, 'Failed to resend');
            return false;
        }
    };

    const backToPhone = () => setStep('phone');

    return {
        step,
        setStep,
        countdown,
        sendOtp,
        verifyOtp,
        resendOtp,
        backToPhone,
        isSending: sendOtpMutation.isPending,
        isVerifying: verifyOtpMutation.isPending,
        loading: sendOtpMutation.isPending || verifyOtpMutation.isPending,
    };
}
