import { useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePhoneOtpFlow } from '@/features/auth/use-phone-otp-flow';

export function PhoneOtpForm() {
    const {
        step,
        phone,
        setPhoneDigits,
        otp,
        loading,
        countdown,
        sendOtp,
        verifyOtp,
        resendOtp,
        handleOtpChange,
        applyPastedOtp,
        resetOtpAndBackToPhone,
    } = usePhoneOtpFlow();

    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);

    const handleSendOtp = async (event: React.FormEvent) => {
        event.preventDefault();
        const sent = await sendOtp();
        if (sent) {
            setTimeout(() => inputsRef.current[0]?.focus(), 100);
        }
    };

    const onOtpChange = (index: number, value: string) => {
        const { nextOtp, shouldVerify } = handleOtpChange(index, value);

        if (value.replace(/\D/g, '').slice(-1) && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }

        if (shouldVerify) {
            void verifyOtp(nextOtp.join('')).then((ok) => {
                if (!ok) {
                    setTimeout(() => inputsRef.current[0]?.focus(), 50);
                }
            });
        }
    };

    const handleOtpKeyDown = (index: number, event: React.KeyboardEvent) => {
        if (event.key === 'Backspace' && !otp[index] && index > 0) {
            inputsRef.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (event: React.ClipboardEvent) => {
        const pasted = applyPastedOtp(event.clipboardData.getData('text'));
        if (!pasted) return;
        void verifyOtp(pasted);
    };

    const handleResend = async () => {
        const resent = await resendOtp();
        if (resent) {
            setTimeout(() => inputsRef.current[0]?.focus(), 100);
        }
    };

    return (
        <AnimatePresence mode="wait">
            {step === 'phone' ? (
                <motion.form
                    key="phone"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18 }}
                    onSubmit={handleSendOtp}
                    className="space-y-4"
                >
                    <div className="space-y-1.5">
                        <Label htmlFor="phone">Mobile number</Label>
                        <div className="flex">
                            <span className="flex h-9 items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground select-none">
                                +91
                            </span>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="9876543210"
                                value={phone}
                                onChange={(event) => setPhoneDigits(event.target.value)}
                                required
                                className="rounded-l-none"
                                inputMode="numeric"
                            />
                        </div>
                        <p className="text-xs text-muted-foreground">Indian numbers only (starts with 6–9)</p>
                    </div>

                    <Button type="submit" className="w-full" disabled={loading}>
                        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                        Send OTP
                    </Button>
                </motion.form>
            ) : (
                <motion.div
                    key="otp"
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-5"
                >
                    <div className="text-center">
                        <p className="text-sm text-muted-foreground">
                            Enter the 6-digit OTP sent to <strong>+91 {phone}</strong>
                        </p>
                    </div>

                    <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                        {otp.map((digit, index) => (
                            <motion.input
                                key={index}
                                ref={(element) => {
                                    inputsRef.current[index] = element;
                                }}
                                type="text"
                                inputMode="numeric"
                                maxLength={1}
                                value={digit}
                                onChange={(event) => onOtpChange(index, event.target.value)}
                                onKeyDown={(event) => handleOtpKeyDown(index, event)}
                                className="h-12 w-10 rounded-md border bg-background text-center text-lg font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                initial={{ scale: 0.8, opacity: 0 }}
                                animate={{ scale: 1, opacity: 1 }}
                                transition={{ delay: index * 0.04, duration: 0.2 }}
                                disabled={loading}
                            />
                        ))}
                    </div>

                    {loading && (
                        <div className="flex justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                        <button
                            type="button"
                            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                                resetOtpAndBackToPhone();
                            }}
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Change number
                        </button>
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={countdown > 0}
                            className="text-muted-foreground hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                        >
                            {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                        </button>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
