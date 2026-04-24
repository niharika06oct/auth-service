import { useRef, useState } from 'react';
import { useForm } from '@tanstack/react-form';
import { motion, AnimatePresence, type MotionProps } from 'motion/react';
import { Loader2, ArrowRight, RotateCcw } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { usePhoneOtpFlow } from '@/features/auth/use-phone-otp-flow';
import { useMotion } from '@/lib/motion-provider';

const phoneSchema = z.object({
    phone: z.string().regex(/^\d{10}$/, 'Enter a 10-digit Indian mobile number'),
});

const emptyOtp = (): string[] => ['', '', '', '', '', ''];

const otpSchema = z.object({
    otp: z
        .array(z.string())
        .length(6)
        .refine((arr) => arr.every((d) => /^\d$/.test(d)), 'Enter all 6 digits'),
});

export function PhoneOtpForm() {
    const { step, countdown, sendOtp, verifyOtp, resendOtp, backToPhone, isSending, isVerifying } =
        usePhoneOtpFlow();
    const { variants } = useMotion();
    const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
    const [currentPhone, setCurrentPhone] = useState('');

    const phoneForm = useForm({
        defaultValues: { phone: '' },
        validators: { onChange: phoneSchema },
        onSubmit: async ({ value }) => {
            const sent = await sendOtp(value.phone);
            if (sent) {
                setCurrentPhone(value.phone);
                otpForm.reset();
                setTimeout(() => inputsRef.current[0]?.focus(), 100);
            }
        },
    });

    const otpForm = useForm({
        defaultValues: { otp: emptyOtp() },
        validators: { onChange: otpSchema },
        onSubmit: async ({ value }) => {
            const ok = await verifyOtp(currentPhone, value.otp.join(''));
            if (!ok) {
                otpForm.setFieldValue('otp', emptyOtp());
                setTimeout(() => inputsRef.current[0]?.focus(), 50);
            }
        },
    });

    const setOtpDigit = (index: number, digit: string) => {
        const next = [...otpForm.state.values.otp];
        next[index] = digit;
        otpForm.setFieldValue('otp', next);
        return next;
    };

    const handleOtpInputChange = (index: number, value: string) => {
        const digit = value.replace(/\D/g, '').slice(-1);
        const next = setOtpDigit(index, digit);

        if (digit && index < 5) {
            inputsRef.current[index + 1]?.focus();
        }

        if (next.every((d) => d !== '') && next.join('').length === 6) {
            void otpForm.handleSubmit();
        }
    };

    const handleOtpKeyDown = (index: number, event: React.KeyboardEvent) => {
        const otp = otpForm.state.values.otp;
        if (event.key === 'Backspace' && !otp[index] && index > 0) {
            inputsRef.current[index - 1]?.focus();
        }
    };

    const handleOtpPaste = (event: React.ClipboardEvent) => {
        const cleaned = event.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
        if (cleaned.length !== 6) return;
        otpForm.setFieldValue('otp', cleaned.split(''));
        void otpForm.handleSubmit();
    };

    const handleResend = async () => {
        const resent = await resendOtp(currentPhone);
        if (resent) {
            otpForm.setFieldValue('otp', emptyOtp());
            setTimeout(() => inputsRef.current[0]?.focus(), 100);
        }
    };

    return (
        <AnimatePresence mode="wait">
            {step === 'phone' ? (
                <motion.form
                    key="phone"
                    {...(variants.formSwitch as MotionProps)}
                    onSubmit={(event) => {
                        event.preventDefault();
                        void phoneForm.handleSubmit();
                    }}
                    className="space-y-4"
                >
                    <phoneForm.Field
                        name="phone"
                        children={(field) => (
                            <div className="space-y-1.5">
                                <Label htmlFor={field.name}>Mobile number</Label>
                                <div className="flex">
                                    <span className="flex h-9 items-center rounded-l-md border border-r-0 bg-muted px-3 text-sm text-muted-foreground select-none">
                                        +91
                                    </span>
                                    <Input
                                        id={field.name}
                                        type="tel"
                                        placeholder="9876543210"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(event) =>
                                            field.handleChange(event.target.value.replace(/\D/g, '').slice(0, 10))
                                        }
                                        required
                                        className="rounded-l-none"
                                        inputMode="numeric"
                                    />
                                </div>
                                <p className="text-xs text-muted-foreground">Indian numbers only (starts with 6–9)</p>
                            </div>
                        )}
                    />

                    <phoneForm.Subscribe
                        selector={(state) => ({ canSubmit: state.canSubmit })}
                        children={({ canSubmit }) => (
                            <Button type="submit" className="w-full" disabled={isSending || !canSubmit}>
                                {isSending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
                                Send OTP
                            </Button>
                        )}
                    />
                </motion.form>
            ) : (
                <motion.div key="otp" {...(variants.formSwitch as MotionProps)} className="space-y-5">
                    <div className="text-center">
                        <p className="text-sm text-muted-foreground">
                            Enter the 6-digit OTP sent to <strong>+91 {currentPhone}</strong>
                        </p>
                    </div>

                    <otpForm.Field
                        name="otp"
                        children={(field) => (
                            <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                                {field.state.value.map((digit, index) => (
                                    <motion.input
                                        key={index}
                                        ref={(element) => {
                                            inputsRef.current[index] = element;
                                        }}
                                        type="text"
                                        inputMode="numeric"
                                        maxLength={1}
                                        value={digit}
                                        onChange={(event) => handleOtpInputChange(index, event.target.value)}
                                        onKeyDown={(event) => handleOtpKeyDown(index, event)}
                                        className="h-12 w-10 rounded-md border bg-background text-center text-lg font-semibold shadow-sm focus:outline-none focus:ring-2 focus:ring-ring"
                                        {...(variants.otpDigit(index) as MotionProps)}
                                        disabled={isVerifying}
                                    />
                                ))}
                            </div>
                        )}
                    />

                    {isVerifying && (
                        <div className="flex justify-center">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                        </div>
                    )}

                    <div className="flex items-center justify-between text-sm">
                        <button
                            type="button"
                            className="flex items-center gap-1 text-muted-foreground hover:text-foreground"
                            onClick={() => {
                                backToPhone();
                                otpForm.setFieldValue('otp', emptyOtp());
                            }}
                        >
                            <RotateCcw className="h-3.5 w-3.5" />
                            Change number
                        </button>
                        <button
                            type="button"
                            onClick={handleResend}
                            disabled={countdown > 0 || isSending}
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
