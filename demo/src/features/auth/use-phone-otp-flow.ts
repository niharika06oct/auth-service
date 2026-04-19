import { useEffect, useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import { authClient } from '@/lib/auth-client';
import { toast } from '@/hooks/use-toast';
import { useAuthAction } from './use-auth-action';

export type PhoneOtpStep = 'phone' | 'otp';

function createEmptyOtp(): string[] {
    return ['', '', '', '', '', ''];
}

export function usePhoneOtpFlow() {
    const router = useRouter();
    const [step, setStep] = useState<PhoneOtpStep>('phone');
    const [phone, setPhone] = useState('');
    const [otp, setOtp] = useState<string[]>(createEmptyOtp());
    const [countdown, setCountdown] = useState(0);

    const sendOtpAction = useAuthAction();
    const verifyOtpAction = useAuthAction();

    const fullPhone = `+91${phone.replace(/\D/g, '')}`;
    const loading = sendOtpAction.loading || verifyOtpAction.loading;

    useEffect(() => {
        if (countdown <= 0) return;

        const timer = setInterval(() => {
            setCountdown((current) => {
                if (current <= 1) {
                    clearInterval(timer);
                    return 0;
                }
                return current - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [countdown]);

    const startCountdown = () => setCountdown(60);

    const sendOtp = async (): Promise<boolean> => {
        if (phone.replace(/\D/g, '').length !== 10) {
            toast({
                title: 'Invalid number',
                description: 'Enter a 10-digit Indian mobile number.',
                variant: 'destructive',
            });
            return false;
        }

        const { ok } = await sendOtpAction.run(
            () =>
                authClient.phoneNumber.sendOtp({
                    phoneNumber: fullPhone,
                }),
            {
                errorTitle: 'Failed to send OTP',
                silentSuccess: true,
            }
        );

        if (!ok) return false;

        setStep('otp');
        startCountdown();
        return true;
    };

    const verifyOtp = async (code: string): Promise<boolean> => {
        const { ok } = await verifyOtpAction.run(
            () =>
                authClient.phoneNumber.verify({
                    phoneNumber: fullPhone,
                    code,
                }),
            {
                errorTitle: 'Verification failed',
                silentSuccess: true,
                onError: () => {
                    setOtp(createEmptyOtp());
                    return false;
                },
            }
        );

        if (!ok) return false;

        toast({ title: 'Signed in!', description: `Welcome, ${fullPhone}` });
        await router.navigate({ to: '/dashboard' });
        return true;
    };

    const resendOtp = async (): Promise<boolean> => {
        if (countdown > 0) return false;

        const { ok } = await sendOtpAction.run(
            () =>
                authClient.phoneNumber.sendOtp({
                    phoneNumber: fullPhone,
                }),
            {
                errorTitle: 'Failed to resend',
                silentSuccess: true,
            }
        );

        if (!ok) return false;

        setOtp(createEmptyOtp());
        startCountdown();
        return true;
    };

    const setPhoneDigits = (value: string) => {
        setPhone(value.replace(/\D/g, '').slice(0, 10));
    };

    const handleOtpChange = (index: number, value: string): { nextOtp: string[]; shouldVerify: boolean } => {
        const digit = value.replace(/\D/g, '').slice(-1);
        const nextOtp = [...otp];
        nextOtp[index] = digit;
        setOtp(nextOtp);
        return {
            nextOtp,
            shouldVerify: nextOtp.every((entry) => entry !== '') && nextOtp.join('').length === 6,
        };
    };

    const applyPastedOtp = (value: string): string | null => {
        const cleaned = value.replace(/\D/g, '').slice(0, 6);
        if (cleaned.length !== 6) return null;
        setOtp(cleaned.split(''));
        return cleaned;
    };

    const resetOtpAndBackToPhone = () => {
        setStep('phone');
        setOtp(createEmptyOtp());
    };

    return {
        step,
        setStep,
        phone,
        setPhoneDigits,
        otp,
        loading,
        countdown,
        fullPhone,
        sendOtp,
        verifyOtp,
        resendOtp,
        handleOtpChange,
        applyPastedOtp,
        resetOtpAndBackToPhone,
    };
}
