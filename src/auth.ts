import { betterAuth } from 'better-auth';
import { hashPassword, verifyPassword } from 'better-auth/crypto';
import { admin, bearer, jwt, openAPI, organization, phoneNumber, twoFactor } from 'better-auth/plugins';
import type { Pool } from 'pg';
import { pool } from './db.js';
import { RATE_LIMIT_CUSTOM_RULES } from './lib/auth-constants.js';
import { sendEmail } from './lib/email.js';
import { env } from './lib/env.js';
import { buildPhoneTempEmail } from './lib/phone-identity.js';
import { smsSend } from './lib/sms.js';
import { PASSWORD_MIN_LENGTH, getFailedPasswordRule, isValidIndianMobile } from './shared/auth-policies.js';
import { tenantGoogleOAuth } from './lib/tenant-google-oauth.js';

/**
 * Google-style password complexity rules.
 * Applied server-side on every sign-up, password-reset, and change-password call
 * so that the constraint cannot be bypassed by calling the API directly.
 */
function assertPasswordComplexity(password: string): void {
    const failedRule = getFailedPasswordRule(password);
    if (failedRule) {
        throw new Error(`Password must contain ${failedRule.label.toLowerCase()}.`);
    }
}

function buildTenantOrigin(host: string): string {
    return host.startsWith('http://') || host.startsWith('https://') ? host : `https://${host}`;
}

/**
 * Creates a Better Auth instance wired to the supplied pg pool.
 *
 * Accepting a pool (rather than reading from db.ts directly) keeps the
 * factory testable: integration tests pass a Testcontainers pool while
 * production passes the real pool from db.ts.
 */
export function createAuthInstance(dbPool: Pool) {
    const dynamicProtocol: 'https' | 'auto' = env.NODE_ENV === 'production' ? 'https' : 'auto';
    const resolvedBaseURL =
        env.ALLOWED_HOSTS.length > 0
            ? {
                  allowedHosts: env.ALLOWED_HOSTS,
                  fallback: env.BETTER_AUTH_URL,
                  protocol: dynamicProtocol,
              }
            : env.BETTER_AUTH_URL;

    return betterAuth({
        database: dbPool,

        secret: env.BETTER_AUTH_SECRET,
        baseURL: resolvedBaseURL,

        // Every listed hostname is auto-added to trustedOrigins for CSRF protection.
        trustedOrigins: env.ALLOWED_HOSTS.map(buildTenantOrigin),

        advanced: {
            // Secure cookies in production; plain cookies in dev/test for localhost
            useSecureCookies: env.NODE_ENV === 'production',
            defaultCookieAttributes: {
                sameSite: 'strict',
            },
            ipAddress: {
                // Trust ingress-provided client IP headers so rate limiting works
                // consistently behind reverse proxies.
                ipAddressHeaders: ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip'],
            },
            // Cookies are scoped to each tenant's own TLD — not shared across sub-domains.
            // Each tenant reverse-proxies /api/auth/* so cookies stay first-party.
            crossSubDomainCookies: { enabled: false },
        },

        session: {
            expiresIn: 60 * 60 * 24 * 7, // 7-day absolute expiry
            updateAge: 60 * 60 * 24, // Extend expiry when session is accessed after >1 day
            cookieCache: {
                enabled: true,
                maxAge: 5 * 60, // JWT cookie cache valid 5 min; falls through to DB after
            },
        },

        // Rate limiting backed by the DB — no extra Redis instance needed.
        // enabled must be set explicitly; Better Auth defaults it to isProduction.
        rateLimit: {
            enabled: true,
            storage: 'database',
            // Tighter limit on OTP sends: max 3 per phone number per 15 minutes
            // to control SMS costs and prevent abuse.
            customRules: RATE_LIMIT_CUSTOM_RULES,
        },

        emailVerification: {
            sendVerificationEmail: async ({ user, url }) => {
                await sendEmail({
                    to: user.email,
                    subject: 'Verify your CB email address',
                    text: `Click the link to verify your email. It expires in 1 hour.\n\n${url}`,
                    html: `<p>Click <a href="${url}">here</a> to verify your email address. This link expires in 1 hour.</p>`,
                });
            },
        },

        // Email + password: open to all users; tenants are distinguished by org,
        // so the same email address can sign in across multiple tenant apps.
        emailAndPassword: {
            enabled: true,
            requireEmailVerification: false,
            minPasswordLength: PASSWORD_MIN_LENGTH,
            password: {
                hash: async (password: string) => {
                    assertPasswordComplexity(password);
                    return hashPassword(password);
                },
                verify: ({ hash, password }: { hash: string; password: string }) => verifyPassword({ hash, password }),
            },
            sendResetPassword: async ({ user, url }) => {
                await sendEmail({
                    to: user.email,
                    subject: 'Reset your CB password',
                    text: `Click the link below to reset your password. It expires in 1 hour.\n\n${url}`,
                    html: `<p>Click <a href="${url}">here</a> to reset your password. This link expires in 1 hour.</p>`,
                });
            },
        },

        plugins: [
            // --- Multi-tenancy: each tenant maps to one org ---
            organization({
                // Only admin-role users can create organizations via the HTTP API.
                allowUserToCreateOrganization: async (user) => user.role === 'admin',
                invitationExpiresIn: 60 * 60 * 24 * 7, // 7 days
                teams: { enabled: true },
                dynamicAccessControl: { enabled: true },
                sendInvitationEmail: async (data) => {
                    // Build the accept URL on the consuming app's side; only the invitation
                    // ID is needed — the tenant app constructs the full URL.
                    const acceptUrl = `${env.BETTER_AUTH_URL}/api/auth/organization/accept-invitation?id=${data.id}`;
                    await sendEmail({
                        to: data.email,
                        subject: `You've been invited to join ${data.organization.name}`,
                        text: `You've been invited to join ${data.organization.name}.\n\nAccept your invitation:\n${acceptUrl}`,
                        html: `<p>You've been invited to join <strong>${data.organization.name}</strong>.</p><p><a href="${acceptUrl}">Accept invitation</a></p>`,
                    });
                },
            }),

            // --- Accept Authorization: Bearer <token> alongside cookies ---
            bearer(),

            // --- Issue signed JWTs; exposes JWKS endpoint for local verification ---
            jwt(),

            // --- Super-admin management panel ---
            admin(),

            // --- Phone + OTP (primary sign-in method for all users) ---
            phoneNumber({
                // Accepts only Indian mobile numbers in E.164 format
                phoneNumberValidator: isValidIndianMobile,
                sendOTP: async ({ phoneNumber: phone, code }) => {
                    await smsSend(phone, code);
                },
                otpLength: 6,
                expiresIn: 600, // 10-minute OTP expiry; max 3 sends per 15 min (see rateLimit)
                // Auto-create a user account on first successful OTP verification so that
                // email is not required at registration (phone is the sole identity).
                signUpOnVerification: {
                    getTempEmail: (phone) => buildPhoneTempEmail(env.BETTER_AUTH_SECRET, phone),
                    getTempName: (phone) => phone,
                },
            }),

            // --- TOTP 2FA for sensitive accounts ---
            twoFactor({
                issuer: 'CB Auth',
            }),

            // --- Auto-generated OpenAPI docs at /api/auth/reference ---
            openAPI(),

            // --- Per-tenant Google OAuth (each tenant registers their own Google app) ---
            tenantGoogleOAuth({
                pool: dbPool,
                ...(env.GOOGLE_CLIENT_ID && { fallbackClientId: env.GOOGLE_CLIENT_ID }),
                ...(env.GOOGLE_CLIENT_SECRET && { fallbackClientSecret: env.GOOGLE_CLIENT_SECRET }),
            }),
        ],
    });
}

export const auth = createAuthInstance(pool);

export type Auth = typeof auth;
