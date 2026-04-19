import { motion, AnimatePresence } from 'motion/react';
import { Loader2, Eye, EyeOff, Check, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PASSWORD_RULES } from '@/features/auth/constants';
import { useEmailPasswordFlow } from '@/features/auth/use-email-password-flow';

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

export function EmailPasswordForm() {
    const {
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
        loading,
        resending,
        handleSignIn,
        handleSignUp,
        handleReset,
        handleResendVerification,
    } = useEmailPasswordFlow();

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        if (mode === 'signin') {
            await handleSignIn();
            return;
        }
        if (mode === 'signup') {
            await handleSignUp();
            return;
        }
        await handleReset();
    };

    if (verificationEmail) {
        return (
            <motion.div
                className="space-y-4 text-center"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
            >
                <div className="text-4xl">📧</div>
                <h3 className="font-semibold text-lg">Check your inbox</h3>
                <p className="text-sm text-muted-foreground">
                    We sent a verification link to <strong>{verificationEmail}</strong>. Click it to activate your
                    account, then come back here to sign in.
                </p>
                <Button
                    variant="outline"
                    size="sm"
                    onClick={handleResendVerification}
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
        return (
            <motion.div
                className="space-y-4 text-center"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
            >
                <div className="text-4xl">📧</div>
                <h3 className="font-semibold text-lg">Check your email</h3>
                <p className="text-sm text-muted-foreground">
                    We sent a password reset link to <strong>{email}</strong>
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
                    initial={{ opacity: 0, x: 8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    transition={{ duration: 0.18 }}
                    onSubmit={handleSubmit}
                    className="space-y-4"
                >
                    {mode === 'signup' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="name">Full name</Label>
                            <Input
                                id="name"
                                placeholder="Jane Doe"
                                value={name}
                                onChange={(event) => setName(event.target.value)}
                                required
                            />
                        </div>
                    )}

                    <div className="space-y-1.5">
                        <Label htmlFor="email">Email</Label>
                        <Input
                            id="email"
                            type="email"
                            placeholder="you@example.com"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />
                    </div>

                    {mode !== 'reset' && (
                        <div className="space-y-1.5">
                            <Label htmlFor="password">Password</Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="••••••••"
                                    value={password}
                                    onChange={(event) => setPassword(event.target.value)}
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
                            {mode === 'signup' && password.length > 0 && <PasswordStrength password={password} />}
                        </div>
                    )}

                    <Button
                        type="submit"
                        className="w-full"
                        disabled={loading || (mode === 'signup' && !passwordValid)}
                    >
                        {loading && <Loader2 className="h-4 w-4 animate-spin" />}
                        {mode === 'signin' && 'Sign in'}
                        {mode === 'signup' && 'Create account'}
                        {mode === 'reset' && 'Send reset link'}
                    </Button>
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
