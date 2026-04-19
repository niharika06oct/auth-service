/**
 * Tests for the *actual* env.ts module (not the mirrored schema used in
 * env-schema.test.ts).
 *
 * env-schema.test.ts deliberately avoids importing env.ts because the module
 * calls process.exit(1) on invalid env at load time.  That's fine for validating
 * schema logic, but it means the real parser functions (parseNormalizedHostList,
 * parseServiceApiKeys, the ALLOWED_HOSTS transform) and the superRefine addIssue
 * branches inside env.ts itself are never executed by any existing test.
 *
 * Strategy:
 *  - vi.resetModules() before each test so env.ts is re-evaluated from scratch.
 *  - Mock process.exit to throw instead of killing the process.
 *  - Carefully set/restore only the env keys that env.ts reads.
 *  - Dynamically import env.ts and assert on the outcome.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** Every env key that env.ts reads through the Zod schema. */
const ENV_SCHEMA_KEYS = [
    'NODE_ENV',
    'PORT',
    'BETTER_AUTH_SECRET',
    'BETTER_AUTH_URL',
    'ALLOWED_HOSTS',
    'DATABASE_URL',
    'MSG91_API_KEY',
    'MSG91_SENDER_ID',
    'MSG91_TEMPLATE_ID',
    'RESEND_API_KEY',
    'FROM_EMAIL',
    'GOOGLE_CLIENT_ID',
    'GOOGLE_CLIENT_SECRET',
    'GITHUB_CLIENT_ID',
    'GITHUB_CLIENT_SECRET',
    'AUTH_SERVICE_API_KEY',
    'AUTH_SERVICE_API_KEYS',
    'SKIP_AUTO_BIND_ORGS',
] as const;

/** Minimum set of env vars that produce a successful parse. */
const VALID_BASE: Record<string, string> = {
    BETTER_AUTH_SECRET: 'a'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:4000',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    AUTH_SERVICE_API_KEY: 'b'.repeat(32),
};

/** Snapshot of the schema keys before each test so we can restore them after. */
let savedEnv: Record<string, string | undefined> = {};

beforeEach(() => {
    vi.resetModules();

    vi.spyOn(process, 'exit').mockImplementation((_code?: number): never => {
        throw new Error('process.exit called');
    });
    vi.spyOn(console, 'error').mockImplementation(() => {});

    // Isolate schema-related env vars: save, clear, then set the happy-path base.
    savedEnv = {};
    for (const key of ENV_SCHEMA_KEYS) {
        savedEnv[key] = process.env[key];
        delete process.env[key];
    }
    Object.assign(process.env, VALID_BASE);
});

afterEach(() => {
    vi.restoreAllMocks();

    // Clear any keys we may have added during the test.
    for (const key of ENV_SCHEMA_KEYS) {
        delete process.env[key];
    }
    // Restore original values.
    for (const [key, value] of Object.entries(savedEnv)) {
        if (value !== undefined) {
            process.env[key] = value;
        }
    }
});

// ---------------------------------------------------------------------------
// Parser body coverage
// Lines 17-19 (parseNormalizedHostList non-empty path)
// Lines 26-43 (parseServiceApiKeys non-empty path)
// Line 92    (ALLOWED_HOSTS truthy transform branch)
// ---------------------------------------------------------------------------

describe('parser bodies — non-empty transform inputs', () => {
    it('parses SKIP_AUTO_BIND_ORGS, AUTH_SERVICE_API_KEYS, and ALLOWED_HOSTS when set', async () => {
        process.env.SKIP_AUTO_BIND_ORGS = 'tenant.com, HTTPS://Other.example.com/path , [::1]:4000';
        process.env.AUTH_SERVICE_API_KEYS = `svc:${'x'.repeat(32)},no-id-${'y'.repeat(32)}`;
        process.env.ALLOWED_HOSTS = ' tenant.com , other.example.com ';

        const { env } = (await import('../../lib/env.js')) as { env: Record<string, unknown> };

        expect(env['SKIP_AUTO_BIND_ORGS']).toEqual(['tenant.com', 'other.example.com', '::1']);
        expect(env['AUTH_SERVICE_API_KEYS']).toEqual([
            { id: 'svc', key: 'x'.repeat(32) },
            { id: 'key-2', key: `no-id-${'y'.repeat(32)}` },
        ]);
        expect(env['ALLOWED_HOSTS']).toEqual(['tenant.com', 'other.example.com']);
    });

    it('AUTH_SERVICE_API_KEYS: no-separator entry gets auto-generated id', async () => {
        process.env.AUTH_SERVICE_API_KEY = undefined as unknown as string;
        delete process.env.AUTH_SERVICE_API_KEY;
        process.env.AUTH_SERVICE_API_KEYS = 'c'.repeat(32);

        const { env } = (await import('../../lib/env.js')) as { env: Record<string, unknown> };

        expect((env['AUTH_SERVICE_API_KEYS'] as Array<{ id: string }>)[0]?.id).toBe('key-1');
    });

    it('AUTH_SERVICE_API_KEYS: empty id before colon falls back to auto-generated id', async () => {
        process.env.AUTH_SERVICE_API_KEY = undefined as unknown as string;
        delete process.env.AUTH_SERVICE_API_KEY;
        process.env.AUTH_SERVICE_API_KEYS = `:${'d'.repeat(32)}`;

        const { env } = (await import('../../lib/env.js')) as { env: Record<string, unknown> };

        expect((env['AUTH_SERVICE_API_KEYS'] as Array<{ id: string }>)[0]?.id).toBe('key-1');
    });
});

// ---------------------------------------------------------------------------
// superRefine error paths
// ---------------------------------------------------------------------------

describe('superRefine — missing API keys', () => {
    it('calls process.exit when both AUTH_SERVICE_API_KEY and AUTH_SERVICE_API_KEYS are absent', async () => {
        delete process.env.AUTH_SERVICE_API_KEY;

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
        expect(process.exit).toHaveBeenCalledWith(1);
        expect(console.error).toHaveBeenCalled();
    });
});

describe('superRefine — short key in AUTH_SERVICE_API_KEYS', () => {
    it('calls process.exit when a key entry is shorter than 32 characters', async () => {
        delete process.env.AUTH_SERVICE_API_KEY;
        process.env.AUTH_SERVICE_API_KEYS = 'svc:tooshort';

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
        expect(process.exit).toHaveBeenCalledWith(1);
    });
});

describe('superRefine — SKIP_AUTO_BIND_ORGS duplicate host', () => {
    it('calls process.exit when SKIP_AUTO_BIND_ORGS contains duplicate normalized hosts', async () => {
        // Both entries normalize to 'skip.example.com'
        process.env.SKIP_AUTO_BIND_ORGS = 'skip.example.com,SKIP.example.com:443';

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
        expect(process.exit).toHaveBeenCalledWith(1);
    });
});

// ---------------------------------------------------------------------------
// Production-specific validation rules (lines 218-248)
// ---------------------------------------------------------------------------

describe('superRefine — production checks', () => {
    const PROD_VALID = {
        NODE_ENV: 'production',
        BETTER_AUTH_URL: 'https://auth.example.com',
        ALLOWED_HOSTS: 'auth.example.com',
        MSG91_API_KEY: 'msg91key',
        MSG91_SENDER_ID: 'SENDER',
        MSG91_TEMPLATE_ID: 'tmplid',
        RESEND_API_KEY: 'resend-key',
    };

    it('succeeds with a fully valid production config', async () => {
        Object.assign(process.env, PROD_VALID);

        const { env } = (await import('../../lib/env.js')) as { env: Record<string, unknown> };
        expect(env['NODE_ENV']).toBe('production');
    });

    it('calls process.exit when BETTER_AUTH_URL uses http in production', async () => {
        Object.assign(process.env, PROD_VALID, { BETTER_AUTH_URL: 'http://auth.example.com' });

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
    });

    it('calls process.exit when ALLOWED_HOSTS is empty in production', async () => {
        Object.assign(process.env, PROD_VALID);
        delete process.env.ALLOWED_HOSTS;

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
    });

    it('calls process.exit when MSG91 vars are missing in production', async () => {
        Object.assign(process.env, PROD_VALID);
        delete process.env.MSG91_API_KEY;

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
    });

    it('calls process.exit when RESEND_API_KEY is missing in production', async () => {
        Object.assign(process.env, PROD_VALID);
        delete process.env.RESEND_API_KEY;

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');
    });
});

// ---------------------------------------------------------------------------
// process.exit + console.error block (lines 253-259)
// Covered by any error test above; this test explicitly verifies the console
// output format.
// ---------------------------------------------------------------------------

describe('startup failure output', () => {
    it('logs each invalid field before exiting', async () => {
        delete process.env.AUTH_SERVICE_API_KEY;

        await expect(import('../../lib/env.js')).rejects.toThrow('process.exit called');

        // First call is 'Invalid environment variables:'
        expect(vi.mocked(console.error)).toHaveBeenNthCalledWith(1, 'Invalid environment variables:');
        // Subsequent calls include the field name
        const allCalls = vi.mocked(console.error).mock.calls.flat().join(' ');
        expect(allCalls).toContain('AUTH_SERVICE_API_KEY');
    });
});
