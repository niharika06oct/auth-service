import { Hono } from 'hono';
import type { Pool } from 'pg';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { InternalRoutesDeps } from '../../routes/internal.js';

const SERVICE_KEY = 'a'.repeat(32);
const OTHER_KEY = 'b'.repeat(32);

const TEST_ENV: Record<string, string> = {
    NODE_ENV: 'test',
    PORT: '4000',
    BETTER_AUTH_SECRET: 's'.repeat(32),
    BETTER_AUTH_URL: 'http://localhost:4000',
    DATABASE_URL: 'postgresql://user:pass@localhost:5432/db',
    AUTH_SERVICE_API_KEY: SERVICE_KEY,
};

const ENV_KEYS = Object.keys(TEST_ENV);
const originalEnv = new Map<string, string | undefined>();
for (const key of ENV_KEYS) {
    originalEnv.set(key, process.env[key]);
}

type SessionResult = { user: { id: string }; session: Record<string, unknown> } | null;
type ActiveMemberRoleResult = { role?: unknown } | null;

describe('internal routes', () => {
    let createInternalRouter: typeof import('../../routes/internal.js').createInternalRouter;
    let app: Hono;
    let mockGetSession: ReturnType<typeof vi.fn<(token: string) => Promise<SessionResult>>>;
    let mockGetActiveMemberRole: ReturnType<typeof vi.fn<(token: string) => Promise<ActiveMemberRoleResult>>>;

    const mountApp = (pool?: Pool, depsOverride?: Partial<InternalRoutesDeps>) => {
        app = new Hono();
        app.route(
            '/internal',
            createInternalRouter(
                {
                    api: {
                        getSession: async ({ headers }: { headers: Headers }) => {
                            const authHeader = headers.get('authorization') ?? '';
                            const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
                            return mockGetSession(token);
                        },
                        getActiveMemberRole: async ({ headers }: { headers: Headers }) => {
                            const authHeader = headers.get('authorization') ?? '';
                            const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
                            return mockGetActiveMemberRole(token);
                        },
                    },
                },
                pool,
                depsOverride
            )
        );
    };

    beforeEach(async () => {
        vi.resetModules();

        for (const [key, value] of Object.entries(TEST_ENV)) {
            process.env[key] = value;
        }

        ({ createInternalRouter } = await import('../../routes/internal.js'));

        mockGetSession = vi.fn(async (_token: string) => null);
        mockGetActiveMemberRole = vi.fn(async (_token: string) => null);
        mountApp();
    });

    afterEach(() => {
        for (const key of ENV_KEYS) {
            const value = originalEnv.get(key);
            if (value === undefined) {
                delete process.env[key];
            } else {
                process.env[key] = value;
            }
        }

        vi.restoreAllMocks();
    });

    describe('POST /internal/verify', () => {
        it('returns 401 when Authorization header is missing', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                body: JSON.stringify({ token: 'tok' }),
                headers: { 'content-type': 'application/json' },
            });
            expect(res.status).toBe(401);
            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });

        it('returns 401 when the service key is wrong', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${OTHER_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'tok' }),
            });
            expect(res.status).toBe(401);
        });

        it('returns 400 on non-JSON body', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'text/plain',
                },
                body: 'not json',
            });
            expect(res.status).toBe(400);
        });

        it('returns 400 when token field is missing', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({}),
            });
            expect(res.status).toBe(400);
            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });

        it('returns 400 when token is an empty string', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: '' }),
            });
            expect(res.status).toBe(400);
        });

        it('returns { valid: true } with userId and role when session is found', async () => {
            mockGetSession.mockResolvedValue({
                user: { id: 'user_123' },
                session: { activeOrganizationId: 'org_456', activeOrganizationRole: 'admin' },
            });

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'valid-session-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as {
                valid: boolean;
                userId: string;
                orgId: string;
                role: string;
            };
            expect(body).toMatchObject({
                valid: true,
                userId: 'user_123',
                orgId: 'org_456',
                role: 'admin',
            });
        });

        it('falls back to getActiveMemberRole when the session does not include a role', async () => {
            mockGetSession.mockResolvedValue({
                user: { id: 'user_123' },
                session: { activeOrganizationId: 'org_456' },
            });
            mockGetActiveMemberRole.mockResolvedValue({ role: 'owner' });

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'valid-session-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean; orgId: string; role: string };
            expect(body).toMatchObject({
                valid: true,
                orgId: 'org_456',
                role: 'owner',
            });
            expect(mockGetActiveMemberRole).toHaveBeenCalledWith('valid-session-token');
        });

        it('returns role null when getActiveMemberRole throws', async () => {
            mockGetSession.mockResolvedValue({
                user: { id: 'user_123' },
                session: { activeOrganizationId: 'org_456' },
            });
            mockGetActiveMemberRole.mockRejectedValue(new Error('lookup failed'));

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'valid-session-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean; orgId: string; role: null };
            expect(body).toMatchObject({
                valid: true,
                orgId: 'org_456',
                role: null,
            });
        });

        it('returns role null when getActiveMemberRole returns a non-string role', async () => {
            mockGetSession.mockResolvedValue({
                user: { id: 'user_123' },
                session: { activeOrganizationId: 'org_456' },
            });
            mockGetActiveMemberRole.mockResolvedValue({ role: { name: 'owner' } });

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'valid-session-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean; orgId: string; role: null };
            expect(body).toMatchObject({
                valid: true,
                orgId: 'org_456',
                role: null,
            });
        });

        it('returns { valid: false } when getSession returns null', async () => {
            mockGetSession.mockResolvedValue(null);

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'expired-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });

        it('returns { valid: false } when getSession throws', async () => {
            mockGetSession.mockRejectedValue(new Error('DB error'));

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'bad-token' }),
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });

        it('sets orgId and role to null when session has no active organization', async () => {
            mockGetSession.mockResolvedValue({
                user: { id: 'user_789' },
                session: {},
            });

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'token-without-org' }),
            });

            const body = (await res.json()) as { valid: boolean; orgId: null; role: null };
            expect(body.valid).toBe(true);
            expect(body.orgId).toBeNull();
            expect(body.role).toBeNull();
        });
    });

    describe('POST /internal/org', () => {
        const validBody = {
            name: 'Acme',
            slug: 'tenant.acme.com',
            userId: 'user_123',
        } as const;

        const postInternalOrg = (body: unknown) =>
            app.request('/internal/org', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify(body),
            });

        it('returns 503 when organization creation is not configured', async () => {
            const res = await postInternalOrg(validBody);

            expect(res.status).toBe(503);
            await expect(res.json()).resolves.toEqual({ error: 'Organization plugin not enabled' });
        });

        it('returns 400 when slug normalization resolves to an empty host', async () => {
            const createOrganization = vi.fn(async () => ({ id: 'org_123', slug: 'tenant.acme.com' }));
            const findUserRole = vi.fn(async () => 'admin');
            mountApp(undefined, { createOrganization, findUserRole });

            const res = await postInternalOrg({
                ...validBody,
                slug: 'https://',
            });

            expect(res.status).toBe(400);
            await expect(res.json()).resolves.toEqual({
                error: 'slug resolves to an empty hostname after normalization',
            });
            expect(findUserRole).not.toHaveBeenCalled();
            expect(createOrganization).not.toHaveBeenCalled();
        });

        it('returns 503 when user-role lookup is unavailable', async () => {
            const createOrganization = vi.fn(async () => ({ id: 'org_123', slug: 'tenant.acme.com' }));
            mountApp(undefined, { createOrganization });

            const res = await postInternalOrg(validBody);

            expect(res.status).toBe(503);
            await expect(res.json()).resolves.toEqual({ error: 'Database pool not configured' });
            expect(createOrganization).not.toHaveBeenCalled();
        });

        it('returns 500 when user-role verification throws', async () => {
            const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            const createOrganization = vi.fn(async () => ({ id: 'org_123', slug: 'tenant.acme.com' }));
            const findUserRole = vi.fn(async () => {
                throw new Error('lookup failed');
            });
            mountApp(undefined, { createOrganization, findUserRole });

            const res = await postInternalOrg(validBody);

            expect(res.status).toBe(500);
            await expect(res.json()).resolves.toEqual({ error: 'Failed to verify user role' });
            expect(errorSpy).toHaveBeenCalledWith('Failed to verify user role:', expect.any(Error));
            expect(createOrganization).not.toHaveBeenCalled();
        });

        it('returns 500 when organization creation returns null', async () => {
            const createOrganization = vi.fn(async () => null);
            const findUserRole = vi.fn(async () => 'admin');
            mountApp(undefined, { createOrganization, findUserRole });

            const res = await postInternalOrg(validBody);

            expect(res.status).toBe(500);
            await expect(res.json()).resolves.toEqual({ error: 'Failed to create organization' });
        });

        it('returns 500 when organization creation throws', async () => {
            const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            const createOrganization = vi.fn(async () => {
                throw new Error('create failed');
            });
            const findUserRole = vi.fn(async () => 'admin');
            mountApp(undefined, { createOrganization, findUserRole });

            const res = await postInternalOrg(validBody);

            expect(res.status).toBe(500);
            await expect(res.json()).resolves.toEqual({ error: 'Failed to create organization' });
            expect(errorSpy).toHaveBeenCalledWith('Failed to create organization:', expect.any(Error));
        });
    });

    describe('POST /internal/oauth-config', () => {
        const validBody = {
            orgId: 'org_123',
            provider: 'google',
            clientId: 'client-id',
            clientSecret: 'client-secret',
        } as const;

        it('returns 401 when Authorization header is missing', async () => {
            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify(validBody),
            });

            expect(res.status).toBe(401);
            await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
        });

        it('returns 503 when the database pool is unavailable', async () => {
            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify(validBody),
            });

            expect(res.status).toBe(503);
            await expect(res.json()).resolves.toEqual({ error: 'Database pool not configured' });
        });

        it('returns 400 on invalid JSON', async () => {
            const query = vi.fn(async () => ({ rows: [] }));
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'text/plain',
                },
                body: 'not json',
            });

            expect(res.status).toBe(400);
            expect(query).not.toHaveBeenCalled();
        });

        it('returns 400 when the request body fails validation', async () => {
            const query = vi.fn(async () => ({ rows: [] }));
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ orgId: 'org_123', provider: 'google', clientId: '' }),
            });

            expect(res.status).toBe(400);
            expect(query).not.toHaveBeenCalled();
        });

        it('stores the config and returns ok:true', async () => {
            const query = vi.fn(async () => ({ rows: [] }));
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify(validBody),
            });

            expect(res.status).toBe(200);
            await expect(res.json()).resolves.toEqual({ ok: true });
            expect(query).toHaveBeenCalledTimes(1);
            expect(query).toHaveBeenCalledWith(expect.stringContaining('INSERT INTO tenant_oauth_config'), [
                'org_123',
                'google',
                expect.any(String),
                'client-id',
                'client-secret',
            ]);
        });

        it('returns 500 when saving the config fails', async () => {
            const query = vi.fn(async () => {
                throw new Error('write failed');
            });
            const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${SERVICE_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify(validBody),
            });

            expect(res.status).toBe(500);
            await expect(res.json()).resolves.toEqual({
                error: 'Failed to save OAuth configuration',
            });
            expect(errorSpy).toHaveBeenCalledWith('Failed to upsert oauth config:', expect.any(Error));
        });
    });

    describe('DELETE /internal/oauth-config/:orgId/:provider', () => {
        it('returns 401 when Authorization header is missing', async () => {
            const res = await app.request('/internal/oauth-config/org_123/google', {
                method: 'DELETE',
            });

            expect(res.status).toBe(401);
            await expect(res.json()).resolves.toEqual({ error: 'Unauthorized' });
        });

        it('returns 503 when the database pool is unavailable', async () => {
            const res = await app.request('/internal/oauth-config/org_123/google', {
                method: 'DELETE',
                headers: { authorization: `Bearer ${SERVICE_KEY}` },
            });

            expect(res.status).toBe(503);
            await expect(res.json()).resolves.toEqual({ error: 'Database pool not configured' });
        });

        it('returns 400 for an unsupported provider', async () => {
            const query = vi.fn(async () => ({ rows: [] }));
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config/org_123/twitter', {
                method: 'DELETE',
                headers: { authorization: `Bearer ${SERVICE_KEY}` },
            });

            expect(res.status).toBe(400);
            await expect(res.json()).resolves.toEqual({ error: 'Unsupported provider: twitter' });
            expect(query).not.toHaveBeenCalled();
        });

        it('returns 500 when deleting the config fails', async () => {
            const query = vi.fn(async () => {
                throw new Error('delete failed');
            });
            const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config/org_123/google', {
                method: 'DELETE',
                headers: { authorization: `Bearer ${SERVICE_KEY}` },
            });

            expect(res.status).toBe(500);
            await expect(res.json()).resolves.toEqual({
                error: 'Failed to delete OAuth configuration',
            });
            expect(errorSpy).toHaveBeenCalledWith('Failed to delete oauth config:', expect.any(Error));
        });

        it('deletes the config and returns ok:true', async () => {
            const query = vi.fn(async () => ({ rows: [] }));
            mountApp({ query } as unknown as Pool);

            const res = await app.request('/internal/oauth-config/org_123/google', {
                method: 'DELETE',
                headers: { authorization: `Bearer ${SERVICE_KEY}` },
            });

            expect(res.status).toBe(200);
            await expect(res.json()).resolves.toEqual({ ok: true });
            expect(query).toHaveBeenCalledWith('DELETE FROM tenant_oauth_config WHERE "orgId" = $1 AND provider = $2', [
                'org_123',
                'google',
            ]);
        });
    });

    describe('service key sources', () => {
        it('accepts keys from AUTH_SERVICE_API_KEYS when the legacy key is unset', async () => {
            delete process.env.AUTH_SERVICE_API_KEY;
            process.env.AUTH_SERVICE_API_KEYS = `worker:${OTHER_KEY}`;

            vi.resetModules();
            ({ createInternalRouter } = await import('../../routes/internal.js'));

            mockGetSession = vi.fn(async () => ({
                user: { id: 'user_key_list' },
                session: {},
            }));
            mockGetActiveMemberRole = vi.fn(async () => null);
            mountApp();

            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: {
                    authorization: `Bearer ${OTHER_KEY}`,
                    'content-type': 'application/json',
                },
                body: JSON.stringify({ token: 'valid-session-token' }),
            });

            expect(res.status).toBe(200);
            await expect(res.json()).resolves.toMatchObject({
                valid: true,
                userId: 'user_key_list',
            });
        });
    });
});
