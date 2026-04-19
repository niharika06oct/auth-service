import { beforeEach, describe, expect, it, vi } from 'vitest';

describe('createAuthInstance config', () => {
    beforeEach(() => {
        vi.resetModules();
    });

    it('builds trustedOrigins by prefixing bare hosts with https and preserving explicit schemes', async () => {
        const betterAuthSpy = vi.fn((options) => ({
            options,
            api: {},
            handler: vi.fn(),
        }));

        vi.doMock('better-auth', () => ({
            betterAuth: betterAuthSpy,
        }));
        vi.doMock('better-auth/plugins', () => ({
            admin: vi.fn(() => ({ name: 'admin' })),
            bearer: vi.fn(() => ({ name: 'bearer' })),
            jwt: vi.fn(() => ({ name: 'jwt' })),
            openAPI: vi.fn(() => ({ name: 'openapi' })),
            organization: vi.fn(() => ({ name: 'organization' })),
            phoneNumber: vi.fn(() => ({ name: 'phoneNumber' })),
            twoFactor: vi.fn(() => ({ name: 'twoFactor' })),
        }));
        vi.doMock('../../db.js', () => ({
            pool: {},
        }));
        vi.doMock('../../lib/email.js', () => ({
            sendEmail: vi.fn(),
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                NODE_ENV: 'test',
                BETTER_AUTH_SECRET: 's'.repeat(32),
                BETTER_AUTH_URL: 'http://localhost:4000',
                ALLOWED_HOSTS: ['tenant.example.com', 'http://preview.example.com'],
                GOOGLE_CLIENT_ID: undefined,
                GOOGLE_CLIENT_SECRET: undefined,
            },
        }));
        vi.doMock('../../lib/sms.js', () => ({
            smsSend: vi.fn(),
        }));
        vi.doMock('../../lib/tenant-google-oauth.js', () => ({
            tenantGoogleOAuth: vi.fn(() => ({ name: 'tenantGoogleOAuth' })),
        }));

        const { createAuthInstance } = await import('../../auth.js');

        createAuthInstance({} as never);

        expect(betterAuthSpy).toHaveBeenCalled();
        const options = betterAuthSpy.mock.calls.at(-1)?.[0] as { trustedOrigins: string[] };
        expect(options.trustedOrigins).toEqual(['https://tenant.example.com', 'http://preview.example.com']);
    });

    it('uses https dynamic protocol and secure cookies in production', async () => {
        const betterAuthSpy = vi.fn((options) => ({
            options,
            api: {},
            handler: vi.fn(),
        }));

        vi.doMock('better-auth', () => ({
            betterAuth: betterAuthSpy,
        }));
        vi.doMock('better-auth/plugins', () => ({
            admin: vi.fn(() => ({ name: 'admin' })),
            bearer: vi.fn(() => ({ name: 'bearer' })),
            jwt: vi.fn(() => ({ name: 'jwt' })),
            openAPI: vi.fn(() => ({ name: 'openapi' })),
            organization: vi.fn(() => ({ name: 'organization' })),
            phoneNumber: vi.fn(() => ({ name: 'phoneNumber' })),
            twoFactor: vi.fn(() => ({ name: 'twoFactor' })),
        }));
        vi.doMock('../../db.js', () => ({
            pool: {},
        }));
        vi.doMock('../../lib/email.js', () => ({
            sendEmail: vi.fn(),
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                NODE_ENV: 'production',
                BETTER_AUTH_SECRET: 's'.repeat(32),
                BETTER_AUTH_URL: 'https://auth.example.com',
                ALLOWED_HOSTS: ['tenant.example.com'],
                GOOGLE_CLIENT_ID: undefined,
                GOOGLE_CLIENT_SECRET: undefined,
            },
        }));
        vi.doMock('../../lib/sms.js', () => ({
            smsSend: vi.fn(),
        }));
        vi.doMock('../../lib/tenant-google-oauth.js', () => ({
            tenantGoogleOAuth: vi.fn(() => ({ name: 'tenantGoogleOAuth' })),
        }));

        const { createAuthInstance } = await import('../../auth.js');

        createAuthInstance({} as never);

        const options = betterAuthSpy.mock.calls.at(-1)?.[0] as {
            baseURL: { protocol: string; fallback: string; allowedHosts: string[] };
            advanced: { useSecureCookies: boolean };
        };
        expect(options.baseURL).toEqual({
            allowedHosts: ['tenant.example.com'],
            fallback: 'https://auth.example.com',
            protocol: 'https',
        });
        expect(options.advanced.useSecureCookies).toBe(true);
    });

    it('enforces password complexity before hashing and uses the email adapter for verification emails', async () => {
        const betterAuthSpy = vi.fn((options) => ({
            options,
            api: {},
            handler: vi.fn(),
        }));
        const hashPasswordMock = vi.fn(async (password: string) => `hashed:${password}`);
        const sendEmailMock = vi.fn(async () => {});

        vi.doMock('better-auth', () => ({
            betterAuth: betterAuthSpy,
        }));
        vi.doMock('better-auth/crypto', () => ({
            hashPassword: hashPasswordMock,
            verifyPassword: vi.fn(),
        }));
        vi.doMock('better-auth/plugins', () => ({
            admin: vi.fn(() => ({ name: 'admin' })),
            bearer: vi.fn(() => ({ name: 'bearer' })),
            jwt: vi.fn(() => ({ name: 'jwt' })),
            openAPI: vi.fn(() => ({ name: 'openapi' })),
            organization: vi.fn(() => ({ name: 'organization' })),
            phoneNumber: vi.fn(() => ({ name: 'phoneNumber' })),
            twoFactor: vi.fn(() => ({ name: 'twoFactor' })),
        }));
        vi.doMock('../../db.js', () => ({
            pool: {},
        }));
        vi.doMock('../../lib/email.js', () => ({
            sendEmail: sendEmailMock,
        }));
        vi.doMock('../../lib/env.js', () => ({
            env: {
                NODE_ENV: 'test',
                BETTER_AUTH_SECRET: 's'.repeat(32),
                BETTER_AUTH_URL: 'http://localhost:4000',
                ALLOWED_HOSTS: [],
                GOOGLE_CLIENT_ID: undefined,
                GOOGLE_CLIENT_SECRET: undefined,
            },
        }));
        vi.doMock('../../lib/sms.js', () => ({
            smsSend: vi.fn(),
        }));
        vi.doMock('../../lib/tenant-google-oauth.js', () => ({
            tenantGoogleOAuth: vi.fn(() => ({ name: 'tenantGoogleOAuth' })),
        }));

        const { createAuthInstance } = await import('../../auth.js');

        createAuthInstance({} as never);

        const options = betterAuthSpy.mock.calls.at(-1)?.[0] as {
            emailAndPassword: { password: { hash: (password: string) => Promise<string> } };
            emailVerification: {
                sendVerificationEmail: (input: { user: { email: string }; url: string }) => Promise<void>;
            };
        };

        await expect(options.emailAndPassword.password.hash('weak')).rejects.toThrow(
            'Password must contain at least 12 characters.'
        );
        expect(hashPasswordMock).not.toHaveBeenCalled();

        await expect(options.emailAndPassword.password.hash('StrongPass123!')).resolves.toBe('hashed:StrongPass123!');
        expect(hashPasswordMock).toHaveBeenCalledWith('StrongPass123!');

        await options.emailVerification.sendVerificationEmail({
            user: { email: 'tester@example.com' },
            url: 'https://app.example.com/verify',
        });
        expect(sendEmailMock).toHaveBeenCalledWith(
            expect.objectContaining({
                to: 'tester@example.com',
                subject: 'Verify your CB email address',
            })
        );
    });
});
