import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthApiLike } from '../../lib/auto-bind.js';

const TEST_ENV: Record<string, string> = {
    NODE_ENV: 'test',
    PORT: '4000',
    BETTER_AUTH_SECRET: 's'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:4000',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    AUTH_SERVICE_API_KEY: 'a'.repeat(32),
};

const ENV_KEYS = Object.keys(TEST_ENV);
const originalEnv = new Map<string, string | undefined>();
for (const key of ENV_KEYS) {
    originalEnv.set(key, process.env[key]);
}

type AutoBindModule = typeof import('../../lib/auto-bind.js');

describe('auto-bind helpers', () => {
    let autoBind: AutoBindModule;

    beforeEach(async () => {
        vi.resetModules();

        for (const [key, value] of Object.entries(TEST_ENV)) {
            process.env[key] = value;
        }

        autoBind = await import('../../lib/auto-bind.js');
    });

    afterEach(() => {
        vi.restoreAllMocks();

        for (const key of ENV_KEYS) {
            const value = originalEnv.get(key);
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }
    });

    it('falls back to the raw set-cookie header when getSetCookie is unavailable', async () => {
        const base = new Response('ok', {
            status: 201,
            statusText: 'Created',
            headers: { 'content-type': 'text/plain' },
        });
        const extra = {
            get: vi.fn((name: string) => (name === 'set-cookie' ? 'session=abc; Path=/; HttpOnly' : null)),
        } as unknown as Headers;

        const merged = autoBind.mergeSetCookieHeaders(base, extra);

        expect(merged.status).toBe(201);
        expect(merged.headers.get('set-cookie')).toBe('session=abc; Path=/; HttpOnly');
        expect(await merged.text()).toBe('ok');
    });

    it('appends every cookie returned by getSetCookie when available', () => {
        const base = new Response(null, {
            headers: { 'x-test': '1' },
        });
        const extra = {
            getSetCookie: vi.fn(() => ['session=abc; Path=/', 'csrf=def; Path=/']),
            get: vi.fn(),
        } as unknown as Headers;

        const merged = autoBind.mergeSetCookieHeaders(base, extra);

        expect(extra.get).not.toHaveBeenCalled();
        expect(merged.headers.get('set-cookie')).toContain('session=abc; Path=/');
        expect(merged.headers.get('set-cookie')).toContain('csrf=def; Path=/');
    });

    it('returns the matching organization id from findOrganizationIdBySlug', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })),
        };

        await expect(autoBind.findOrganizationIdBySlug(pool as never, 'tenant-slug')).resolves.toBe('org_123');
        expect(pool.query).toHaveBeenCalledWith('SELECT id FROM organization WHERE LOWER(slug) = LOWER($1) LIMIT 1', [
            'tenant-slug',
        ]);
    });

    it('returns null from findOrganizationIdBySlug when no organization matches', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [] })),
        };

        await expect(autoBind.findOrganizationIdBySlug(pool as never, 'missing-slug')).resolves.toBeNull();
    });

    it('returns cached result on the second call without hitting the DB', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_cached' }] })),
        };

        const first = await autoBind.findOrganizationIdBySlug(pool as never, 'cached-slug');
        const second = await autoBind.findOrganizationIdBySlug(pool as never, 'cached-slug');

        expect(first).toBe('org_cached');
        expect(second).toBe('org_cached');
        expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('caches null results to avoid repeated DB hits for unknown slugs', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [] })),
        };

        await autoBind.findOrganizationIdBySlug(pool as never, 'unknown-slug');
        const second = await autoBind.findOrganizationIdBySlug(pool as never, 'unknown-slug');

        expect(second).toBeNull();
        expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('treats slug lookups case-insensitively for cache hits', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })),
        };

        await autoBind.findOrganizationIdBySlug(pool as never, 'Tenant.Example.Com');
        const second = await autoBind.findOrganizationIdBySlug(pool as never, 'tenant.example.com');

        expect(second).toBe('org_123');
        expect(pool.query).toHaveBeenCalledTimes(1);
    });

    it('re-queries the DB after the cache entry expires', async () => {
        autoBind.clearOrgSlugCache();
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })),
        };

        await autoBind.findOrganizationIdBySlug(pool as never, 'expiring-slug');

        // Move Date.now() past the TTL
        vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 11 * 60 * 1000);

        await autoBind.findOrganizationIdBySlug(pool as never, 'expiring-slug');

        expect(pool.query).toHaveBeenCalledTimes(2);
    });

    it('returns false for non-Error values in isAlreadyMemberError', () => {
        expect(autoBind.isAlreadyMemberError({ message: 'already a member' })).toBe(false);
    });

    it('rethrows non-idempotent addMember errors from bindUserToOrg', async () => {
        const authApi: AuthApiLike = {
            addMember: vi.fn(async () => {
                throw new Error('database unavailable');
            }),
            setActiveOrganization: vi.fn(),
        };

        await expect(
            autoBind.bindUserToOrg(authApi, {
                orgId: 'org_123',
                userId: 'user_123',
                sessionToken: 'token_123',
            })
        ).rejects.toThrow('database unavailable');
        expect(authApi.setActiveOrganization).not.toHaveBeenCalled();
    });

    it('returns null and warns when setActiveOrganization fails', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const authApi: AuthApiLike = {
            addMember: vi.fn(async () => ({})),
            setActiveOrganization: vi.fn(async () => new Response(null, { status: 500 })),
        };

        const result = await autoBind.bindUserToOrg(authApi, {
            orgId: 'org_123',
            userId: 'user_123',
            sessionToken: 'token_123',
        });

        expect(result).toBeNull();
        expect(warnSpy).toHaveBeenCalledWith('Auto-bind: setActiveOrganization failed (status: 500)');
    });

    it('returns the original response when the auth response body is not valid JSON', async () => {
        const pool = {
            query: vi.fn(),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response('not-json', {
            status: 200,
            headers: { 'content-type': 'application/json' },
        });

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
        expect(pool.query).not.toHaveBeenCalled();
        expect(authApi.addMember).not.toHaveBeenCalled();
    });

    it('returns the original response when the request host is explicitly skipped', async () => {
        const pool = {
            query: vi.fn(),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(
            JSON.stringify({
                token: 'session-token',
                user: { id: 'user_123' },
            }),
            {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }
        );

        const result = await autoBind.autoBindAfterAuth(
            authApi,
            pool as never,
            request,
            response,
            new Set<string>(['tenant.example.com'])
        );

        expect(result).toBe(response);
        expect(pool.query).not.toHaveBeenCalled();
        expect(authApi.addMember).not.toHaveBeenCalled();
    });

    it('returns early for requests outside the auto-bind auth paths', async () => {
        const pool = {
            query: vi.fn(),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/session', {
            method: 'GET',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(JSON.stringify({ ok: true }), { status: 200 });

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('returns the original response when the auth response status is not ok', async () => {
        const pool = {
            query: vi.fn(),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(JSON.stringify({ error: 'bad credentials' }), {
            status: 401,
        });

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('warns and returns the original response when no matching organization exists', async () => {
        const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
        const pool = {
            query: vi.fn(async () => ({ rows: [] })),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/sign-up/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(
            JSON.stringify({
                token: 'session-token',
                user: { id: 'user_123' },
            }),
            {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }
        );

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
        expect(warnSpy).toHaveBeenCalledWith('Auto-bind skipped: org matching host "tenant.example.com" was not found');
        expect(authApi.addMember).not.toHaveBeenCalled();
    });

    it('binds the user and merges returned session cookies on success', async () => {
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(async () => ({})),
            setActiveOrganization: vi.fn(async ({ headers }) => {
                expect(headers.get('authorization')).toBe('Bearer session-token');
                return new Response(null, {
                    status: 200,
                    headers: { 'set-cookie': 'session=updated; Path=/; HttpOnly' },
                });
            }),
        };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(
            JSON.stringify({
                token: 'session-token',
                user: { id: 'user_123' },
            }),
            {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }
        );

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(authApi.addMember).toHaveBeenCalledWith({
            body: { organizationId: 'org_123', userId: 'user_123', role: 'member' },
        });
        expect(result).not.toBe(response);
        expect(result.headers.get('set-cookie')).toBe('session=updated; Path=/; HttpOnly');
        expect(await result.json()).toEqual({
            token: 'session-token',
            user: { id: 'user_123' },
        });
    });

    it('returns the original response when binding cannot update the active organization', async () => {
        const pool = {
            query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(async () => ({})),
            setActiveOrganization: vi.fn(async () => new Response(null, { status: 500 })),
        };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(
            JSON.stringify({
                token: 'session-token',
                user: { id: 'user_123' },
            }),
            {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }
        );

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
    });

    it('logs and returns the original response when organization lookup throws', async () => {
        const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
        const pool = {
            query: vi.fn(async () => {
                throw new Error('db failure');
            }),
        };
        const authApi: AuthApiLike = {
            addMember: vi.fn(),
            setActiveOrganization: vi.fn(),
        };
        const request = new Request('http://service.test/api/auth/sign-up/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });
        const response = new Response(
            JSON.stringify({
                token: 'session-token',
                user: { id: 'user_123' },
            }),
            {
                status: 200,
                headers: { 'content-type': 'application/json' },
            }
        );

        const result = await autoBind.autoBindAfterAuth(authApi, pool as never, request, response, new Set<string>());

        expect(result).toBe(response);
        expect(errorSpy).toHaveBeenCalledWith('Auto-bind failed for host "tenant.example.com":', expect.any(Error));
    });
});

describe('requireRegisteredHost', () => {
    let autoBind: AutoBindModule;

    beforeEach(async () => {
        vi.resetModules();

        for (const [key, value] of Object.entries(TEST_ENV)) {
            process.env[key] = value;
        }

        autoBind = await import('../../lib/auto-bind.js');
    });

    afterEach(() => {
        vi.restoreAllMocks();

        for (const key of ENV_KEYS) {
            const value = originalEnv.get(key);
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }
    });

    it('returns null for excluded OAuth callback paths regardless of host registration', async () => {
        const pool = { query: vi.fn() };
        const request = new Request('http://service.test/api/auth/sign-in/google/callback', {
            method: 'GET',
            headers: { 'x-forwarded-host': 'tenant.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(result).toBeNull();
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('returns 403 for any non-excluded path when the forwarded host has no registered org', async () => {
        const pool = { query: vi.fn(async () => ({ rows: [] })) };
        const request = new Request('http://service.test/api/auth/session', {
            method: 'GET',
            headers: { 'x-forwarded-host': 'tenant.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(result?.status).toBe(403);
        expect(pool.query).toHaveBeenCalled();
    });

    it('returns null when X-Forwarded-Host header is absent', async () => {
        const pool = { query: vi.fn() };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(result).toBeNull();
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('throws in production when X-Forwarded-Host header is absent', async () => {
        const productionOverrides: Record<string, string> = {
            BETTER_AUTH_URL: 'https://auth.example.com',
            ALLOWED_HOSTS: 'tenant.example.com',
            MSG91_API_KEY: 'msg91-key',
            MSG91_SENDER_ID: 'sender',
            MSG91_TEMPLATE_ID: 'template',
            RESEND_API_KEY: 'resend-key',
        };

        for (const [key, value] of Object.entries(productionOverrides)) {
            process.env[key] = value;
        }
        process.env.NODE_ENV = 'production';

        vi.resetModules();
        autoBind = await import('../../lib/auto-bind.js');

        const pool = { query: vi.fn() };
        const request = new Request('https://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { host: 'tenant.example.com' },
        });

        await expect(autoBind.requireRegisteredHost(pool as never, request, new Set())).rejects.toThrow(
            'X-Forwarded-Host header is required in production'
        );
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('returns null when the host is in the skip list', async () => {
        const pool = { query: vi.fn() };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { 'x-forwarded-host': 'skipped.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set(['skipped.example.com']));

        expect(result).toBeNull();
        expect(pool.query).not.toHaveBeenCalled();
    });

    it('returns 403 when no org is registered for the forwarded host', async () => {
        const pool = { query: vi.fn(async () => ({ rows: [] })) };
        const request = new Request('http://service.test/api/auth/sign-in/email', {
            method: 'POST',
            headers: { 'x-forwarded-host': 'tenant.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(result).not.toBeNull();
        expect(result?.status).toBe(403);
        const body = (await result?.json()) as { error: string };
        expect(body.error).toMatch(/tenant not registered/i);
    });

    it('returns null when an org is registered for the forwarded host', async () => {
        const pool = { query: vi.fn(async () => ({ rows: [{ id: 'org_123' }] })) };
        const request = new Request('http://service.test/api/auth/phone-number/verify', {
            method: 'POST',
            headers: { 'x-forwarded-host': 'tenant.example.com' },
        });

        const result = await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(result).toBeNull();
    });

    it('normalizes the forwarded host before lookup (strips port)', async () => {
        const pool = { query: vi.fn(async () => ({ rows: [] })) };
        const request = new Request('http://service.test/api/auth/sign-up/email', {
            method: 'POST',
            headers: { 'x-forwarded-host': 'tenant.example.com:443' },
        });

        await autoBind.requireRegisteredHost(pool as never, request, new Set());

        expect(pool.query).toHaveBeenCalledWith(expect.any(String), ['tenant.example.com']);
    });
});
