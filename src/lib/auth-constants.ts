export const RATE_LIMIT_CUSTOM_RULES = {
    '/phone-number/send-otp': { window: 15 * 60, max: 3 },
    '/send-verification-email': { window: 15 * 60, max: 3 },
} as const;

export const AUTO_BIND_PATHS = new Set([
    '/api/auth/phone-number/verify',
    '/api/auth/sign-in/email',
    '/api/auth/sign-up/email',
]);

/**
 * OAuth provider callbacks arrive at the auth service's own domain (not the
 * tenant's domain), so their X-Forwarded-Host will never match a tenant org.
 */
export const GUARD_EXCLUDED_PATHS = new Set(['/api/auth/sign-in/google/callback']);
