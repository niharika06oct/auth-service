import { describe, expect, it } from 'vitest';
import { envSchema, parseNormalizedHostList, parseServiceApiKeys } from '../../lib/env-schema.js';

const minimalValidEnv = {
    BETTER_AUTH_SECRET: 'a'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:4000',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    AUTH_SERVICE_API_KEY: 'b'.repeat(32),
};

describe('env-schema helpers', () => {
    it('parses keyed and key-only internal service keys', () => {
        expect(parseServiceApiKeys(`api:${'c'.repeat(32)},${'d'.repeat(32)}`)).toEqual([
            { id: 'api', key: 'c'.repeat(32) },
            { id: 'key-2', key: 'd'.repeat(32) },
        ]);
    });

    it('normalizes skip-auto-bind host lists', () => {
        expect(parseNormalizedHostList(' Tenant.Example.COM:443,https://other.example.com/path,[::1]:3000 ')).toEqual([
            'tenant.example.com',
            'other.example.com',
            '::1',
        ]);
    });
});

describe('envSchema', () => {
    it('parses a minimal valid config', () => {
        const result = envSchema.safeParse(minimalValidEnv);
        expect(result.success).toBe(true);
    });

    it('applies defaults for NODE_ENV, PORT and FROM_EMAIL', () => {
        const result = envSchema.safeParse(minimalValidEnv);
        expect(result.success).toBe(true);
        if (!result.success) return;

        expect(result.data.NODE_ENV).toBe('development');
        expect(result.data.PORT).toBe(4000);
        expect(result.data.FROM_EMAIL).toBe('auth@noreply.example.com');
    });

    it('parses AUTH_SERVICE_API_KEYS when legacy key is absent', () => {
        const result = envSchema.safeParse({
            ...minimalValidEnv,
            AUTH_SERVICE_API_KEY: undefined,
            AUTH_SERVICE_API_KEYS: `backend:${'c'.repeat(32)},${'d'.repeat(32)}`,
        });

        expect(result.success).toBe(true);
        if (!result.success) return;

        expect(result.data.AUTH_SERVICE_API_KEYS).toEqual([
            { id: 'backend', key: 'c'.repeat(32) },
            { id: 'key-2', key: 'd'.repeat(32) },
        ]);
    });

    it('fails when both AUTH_SERVICE_API_KEY and AUTH_SERVICE_API_KEYS are missing', () => {
        const result = envSchema.safeParse({
            ...minimalValidEnv,
            AUTH_SERVICE_API_KEY: undefined,
            AUTH_SERVICE_API_KEYS: undefined,
        });

        expect(result.success).toBe(false);
        if (result.success) return;

        expect(result.error.flatten().fieldErrors.AUTH_SERVICE_API_KEY?.[0]).toContain(
            'Set AUTH_SERVICE_API_KEY or AUTH_SERVICE_API_KEYS'
        );
    });

    it('fails when any AUTH_SERVICE_API_KEYS entry is shorter than 32 chars', () => {
        const result = envSchema.safeParse({
            ...minimalValidEnv,
            AUTH_SERVICE_API_KEY: undefined,
            AUTH_SERVICE_API_KEYS: `good:${'e'.repeat(32)},bad:short`,
        });

        expect(result.success).toBe(false);
        if (result.success) return;

        const keyErrors = result.error.flatten().fieldErrors.AUTH_SERVICE_API_KEYS ?? [];
        expect(keyErrors.some((entry) => entry.includes('must be at least 32 characters'))).toBe(true);
    });

    it('fails when SKIP_AUTO_BIND_ORGS has duplicate normalized hosts', () => {
        const result = envSchema.safeParse({
            ...minimalValidEnv,
            SKIP_AUTO_BIND_ORGS: 'skip.example.com,SKIP.example.com:443',
        });

        expect(result.success).toBe(false);
        if (result.success) return;

        expect(result.error.flatten().fieldErrors.SKIP_AUTO_BIND_ORGS?.[0]).toContain('Duplicate');
    });

    it('enforces production-only constraints (table-driven)', () => {
        const cases: Array<{
            name: string;
            input: Record<string, unknown>;
            expectedPath: string;
        }> = [
            {
                name: 'https required for BETTER_AUTH_URL',
                input: {
                    ...minimalValidEnv,
                    NODE_ENV: 'production',
                    BETTER_AUTH_URL: 'http://auth.example.com',
                    ALLOWED_HOSTS: 'auth.example.com',
                    MSG91_API_KEY: 'msg',
                    MSG91_SENDER_ID: 'snd',
                    MSG91_TEMPLATE_ID: 'tpl',
                    RESEND_API_KEY: 'resend',
                },
                expectedPath: 'BETTER_AUTH_URL',
            },
            {
                name: 'ALLOWED_HOSTS required in production',
                input: {
                    ...minimalValidEnv,
                    NODE_ENV: 'production',
                    BETTER_AUTH_URL: 'https://auth.example.com',
                    MSG91_API_KEY: 'msg',
                    MSG91_SENDER_ID: 'snd',
                    MSG91_TEMPLATE_ID: 'tpl',
                    RESEND_API_KEY: 'resend',
                },
                expectedPath: 'ALLOWED_HOSTS',
            },
            {
                name: 'MSG91 credentials required in production',
                input: {
                    ...minimalValidEnv,
                    NODE_ENV: 'production',
                    BETTER_AUTH_URL: 'https://auth.example.com',
                    ALLOWED_HOSTS: 'auth.example.com',
                    RESEND_API_KEY: 'resend',
                },
                expectedPath: 'MSG91_API_KEY',
            },
            {
                name: 'RESEND_API_KEY required in production',
                input: {
                    ...minimalValidEnv,
                    NODE_ENV: 'production',
                    BETTER_AUTH_URL: 'https://auth.example.com',
                    ALLOWED_HOSTS: 'auth.example.com',
                    MSG91_API_KEY: 'msg',
                    MSG91_SENDER_ID: 'snd',
                    MSG91_TEMPLATE_ID: 'tpl',
                },
                expectedPath: 'RESEND_API_KEY',
            },
        ];

        for (const testCase of cases) {
            const result = envSchema.safeParse(testCase.input);
            expect(result.success, testCase.name).toBe(false);
            if (result.success) continue;

            expect(result.error.flatten().fieldErrors[testCase.expectedPath], testCase.name).toBeDefined();
        }
    });
});
