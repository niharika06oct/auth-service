const PASSWORD_MIN_LENGTH = 12;

const PASSWORD_REGEX_RULES = [
    {
        id: 'length',
        label: `At least ${PASSWORD_MIN_LENGTH} characters`,
        re: new RegExp(`^.{${PASSWORD_MIN_LENGTH},}$`),
    },
    { id: 'lower', label: 'One lowercase letter', re: /[a-z]/ },
    { id: 'upper', label: 'One uppercase letter', re: /[A-Z]/ },
    { id: 'number', label: 'One number', re: /[0-9]/ },
    { id: 'special', label: 'One special character', re: /[^a-zA-Z0-9]/ },
] as const;

export const PASSWORD_RULES = PASSWORD_REGEX_RULES.map((rule) => ({
    id: rule.id,
    label: rule.label,
    test: (password: string) => rule.re.test(password),
}));

export function isPasswordValid(password: string): boolean {
    return PASSWORD_REGEX_RULES.every((rule) => rule.re.test(password));
}

export const PASSWORD_MIN_LENGTH_LABEL = PASSWORD_MIN_LENGTH;

export const LOGIN_TAB_DEFINITIONS = [
    {
        id: 'email',
        label: 'Email',
        title: 'Email & Password',
        description: 'Sign in or create an account with your email address.',
        icon: 'mail',
    },
    {
        id: 'phone',
        label: 'Phone OTP',
        title: 'Phone OTP',
        description: 'Get a one-time code on your Indian mobile number (+91).',
        icon: 'smartphone',
    },
    {
        id: 'google',
        label: 'Google',
        title: 'Google OAuth',
        description: "Sign in with your Google account using this tenant's Google app.",
        icon: 'globe',
    },
    {
        id: '2fa',
        label: '2FA',
        title: 'Two-Factor Auth',
        description: 'Verify with your authenticator app or manage 2FA settings.',
        icon: 'shield-check',
    },
] as const;

export type LoginTabId = (typeof LOGIN_TAB_DEFINITIONS)[number]['id'];

export const LANDING_AUTH_METHODS = [
    {
        icon: 'mail',
        title: 'Email & Password',
        description: 'Classic credential-based auth with sign-up, sign-in, and secure password reset via email link.',
        badge: 'Always available',
        color: 'text-blue-500',
        bg: 'bg-blue-50 dark:bg-blue-950',
    },
    {
        icon: 'smartphone',
        title: 'Phone OTP',
        description: 'Passwordless sign-in with a 6-digit OTP sent to an Indian mobile number (+91) via SMS.',
        badge: 'India +91',
        color: 'text-green-500',
        bg: 'bg-green-50 dark:bg-green-950',
    },
    {
        icon: 'globe',
        title: 'Google OAuth',
        description: 'Per-tenant Google sign-in. Each organisation registers its own Google app credentials.',
        badge: 'Per tenant',
        color: 'text-red-500',
        bg: 'bg-red-50 dark:bg-red-950',
    },
    {
        icon: 'shield-check',
        title: 'Two-Factor Auth',
        description: 'TOTP-based 2FA using any authenticator app. Backup codes included for account recovery.',
        badge: 'TOTP',
        color: 'text-purple-500',
        bg: 'bg-purple-50 dark:bg-purple-950',
    },
] as const;

export const LANDING_FEATURES = [
    { icon: 'lock', text: '7-day session with cookie cache' },
    { icon: 'building', text: 'Multi-tenant organisation support' },
    { icon: 'zap', text: 'Rate-limited OTP to prevent abuse' },
] as const;
