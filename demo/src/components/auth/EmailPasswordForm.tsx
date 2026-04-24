import { useForm } from '@tanstack/react-form';
import { motion, AnimatePresence, type MotionProps } from 'motion/react';
import { Loader2, Eye, EyeOff, Check, X } from 'lucide-react';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PASSWORD_RULES, isPasswordValid } from '@/features/auth/constants';
import { useEmailPasswordFlow, type EmailAuthMode } from '@/features/auth/use-email-password-flow';
import { useMotion } from '@/lib/motion-provider';

function PasswordStrength({ password }: { password: string }) {
    const results = PASSWORD_RULES.map((rule) => ({ ...rule, passed: rule.test(password) }));
    const passedCount = results.filter((result) => result.passed).length;

    const strengthColor =
        passedCount <= 1
            ? 'bg-destructive'
            : passedCount <= 3
              ? 'bg-yellow-500'
              : passedCount === 4
                ? 'bg-blue-500'
                : 'bg-green-500';

    return (
        <div className="space-y-2 pt-1">
            <div className="flex gap-1">
                {PASSWORD_RULES.map((rule, index) => (
                    <div
                        key={rule.id}
                        className={`h-1 flex-1 rounded-full transition-colors duration-300 ${index < passedCount ? strengthColor : 'bg-muted'}`}
                    />
                ))}
            </div>
            <ul className="space-y-0.5">
                {results.map((rule) => (
                    <li key={rule.id} className="flex items-center gap-1.5 text-xs">
                        {rule.passed ? (
                            <Check className="h-3 w-3 shrink-0 text-green-500" />
                        ) : (
                            <X className="h-3 w-3 shrink-0 text-muted-foreground" />
                        )}
                        <span className={rule.passed ? 'text-foreground' : 'text-muted-foreground'}>{rule.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

const emailSchema = z.string().email('Enter a valid email address');

function schemaForMode(mode: EmailAuthMode) {
    if (mode === 'reset') {
        return z.object({ name: z.string(), email: emailSchema, password: z.string() });
    }
    if (mode === 'signup') {
        return z.object({
            name: z.string().min(1, 'Name is required'),
            email: emailSchema,
            password: z.string().refine(isPasswordValid, 'Password does not meet requirements'),
        });
    }
    return z.object({
        name: z.string(),
        email: emailSchema,
        password: z.string().min(1, 'Password is required'),
    });
}

export function EmailPasswordForm() {
    const {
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
        resending,
    } = useEmailPasswordFlow();
    const { variants } = useMotion();

    const form = useForm({
        defaultValues: { name: '', email: '', password: '' },
        validators: { onChange: schemaForMode(mode) },
        onSubmit: async ({ value }) => {
            if (mode === 'signin') {
                await signIn({ email: value.email, password: value.password });
                return;
            }
            if (mode === 'signup') {
                await signUp({ email: value.email, password: value.password, name: value.name });
                return;
            }
            await requestReset({ email: value.email });
        },
    });

    if (verificationEmail) {
        return (
            <motion.div className="space-y-4 text-center" {...(variants.scaleIn as MotionProps)}>
                <div className="text-4xl">📧</div>
                <h3 className="font-semibold text-lg">Check your inbox</h3>
                <p className="text-sm text-muted-foreground">
                    We sent a verification link to <strong>{verificationEmail}</strong>. Click it to activate your
                    account, then come back here to sign in.
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={resendVerification}
                    disabled={resending}
                    className="w-full"
                >
                    {resending && <Loader2 className="h-4 w-4 animate-spin" />}
                    Resend verification email
                </Button>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        setVerificationEmail(null);
                        setMode('signin');
                    }}
                >
                    Back to sign in
                </Button>
            </motion.div>
        );
    }

    if (resetSent) {
        const currentEmail = form.state.values.email;
        return (
            <motion.div className="space-y-4 text-center" {...(variants.scaleIn as MotionProps)}>
                <div className="text-4xl">📧</div>
                <h3 className="font-semibold text-lg">Check your email</h3>
                <p className="text-sm text-muted-foreground">
                    We sent a password reset link to <strong>{currentEmail}</strong>
                </p>
                <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        setResetSent(false);
                        setMode('signin');
                    }}
                >
                    Back to sign in
                </Button>
            </motion.div>
        );
    }

    return (
        <div className="space-y-4">
            <AnimatePresence mode="wait">
                <motion.form
                    key={mode}
                    {...(variants.formSwitch as MotionProps)}
                    onSubmit={(event) => {
                        event.preventDefault();
                        void form.handleSubmit();
                    }}
                    className="space-y-4"
                >
                    {mode === 'signup' && (
                        <form.Field
                            name="name"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Full name</Label>
                                    <Input
                                        id={field.name}
                                        placeholder="Jane Doe"
                                        value={field.state.value}
                                        onBlur={field.handleBlur}
                                        onChange={(event) => field.handleChange(event.target.value)}
                                        required
                                    />
                                </div>
                            )}
                        />
                    )}

                    <form.Field
                        name="email"
                        children={(field) => (
                            <div className="space-y-1.5">
                                <Label htmlFor={field.name}>Email</Label>
                                <Input
                                    id={field.name}
                                    type="email"
                                    placeholder="you@example.com"
                                    value={field.state.value}
                                    onBlur={field.handleBlur}
                                    onChange={(event) => field.handleChange(event.target.value)}
                                    required
                                />
                            </div>
                        )}
                    />

                    {mode !== 'reset' && (
                        <form.Field
                            name="password"
                            children={(field) => (
                                <div className="space-y-1.5">
                                    <Label htmlFor={field.name}>Password</Label>
                                    <div className="relative">
                                        <Input
                                            id={field.name}
                                            type={showPassword ? 'text' : 'password'}
                                            placeholder="••••••••"
                                            value={field.state.value}
                                            onBlur={field.handleBlur}
                                            onChange={(event) => field.handleChange(event.target.value)}
                                            required
                                            className="pr-10"
                                        />
                                        <button
                                            type="button"
                                            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                            onClick={() => setShowPassword((value) => !value)}
                                            tabIndex={-1}
                                        >
                                            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                        </button>
                                    </div>
                                    {mode === 'signup' && field.state.value.length > 0 && (
                                        <PasswordStrength password={field.state.value} />
                                    )}
                                </div>
                            )}
                        />
                    )}

                    <form.Subscribe
                        selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
                        children={({ canSubmit, isSubmitting }) => (
                            <Button
                                type="submit"
                                className="w-full"
                                disabled={loading || isSubmitting || !canSubmit}
                            >
                                {(loading || isSubmitting) && <Loader2 className="h-4 w-4 animate-spin" />}
                                {mode === 'signin' && 'Sign in'}
                                {mode === 'signup' && 'Create account'}
                                {mode === 'reset' && 'Send reset link'}
                            </Button>
                        )}
                    />
                </motion.form>
            </AnimatePresence>

            <div className="space-y-2 text-center text-sm">
                {mode === 'signin' && (
                    <p className="text-muted-foreground">
                        No account yet?{' '}
                        <button
                            type="button"
                            className="font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => setMode('signup')}
                        >
                            Create one
                        </button>
                    </p>
                )}
                {mode === 'signup' && (
                    <p className="text-muted-foreground">
                        Already have an account?{' '}
                        <button
                            type="button"
                            className="font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => setMode('signin')}
                        >
                            Sign in
                        </button>
                    </p>
                )}
                {mode !== 'reset' && (
                    <p>
                        <button
                            type="button"
                            className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                            onClick={() => setMode('reset')}
                        >
                            Forgot password?
                        </button>
                    </p>
                )}
                {mode === 'reset' && (
                    <p className="text-muted-foreground">
                        <button
                            type="button"
                            className="font-medium text-primary underline-offset-4 hover:underline"
                            onClick={() => setMode('signin')}
                        >
                            ← Back to sign in
                        </button>
                    </p>
                )}
            </div>
        </div>
    );
}
