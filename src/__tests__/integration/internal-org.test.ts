import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { auth } from '../../auth.js';
import {
    SERVICE_KEY,
    buildInternalHeaders,
    buildPublicAuthHeaders,
    internalJsonRequest,
} from '../helpers/auth-helpers.js';

// ---------------------------------------------------------------------------
// Local helpers
// ---------------------------------------------------------------------------

const TEST_PASSWORD = 'SecureTestPass123!';

let _counter = 0;
function uniq(prefix: string): string {
    return `${prefix}-${Date.now()}-${++_counter}`;
}
function nextIp(): string {
    const n = ++_counter;
    return `10.98.${Math.floor(n / 256) % 256}.${n % 256}`;
}

async function createAdminUser(): Promise<{ userId: string; email: string; token: string }> {
    const email = `${uniq('admin')}@example.com`;
    const result = (await auth.api.createUser({
        body: {
            email,
            password: TEST_PASSWORD,
            name: 'Admin User',
            role: 'admin',
            data: { emailVerified: true },
        },
    })) as { user: { id: string } };

    const signInRes = await app.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: buildPublicAuthHeaders({ ip: nextIp() }),
        body: JSON.stringify({ email, password: TEST_PASSWORD }),
    });
    expect(signInRes.status).toBe(200);
    const { token } = (await signInRes.json()) as { token: string };

    return { userId: result.user.id, email, token };
}

async function createRegularUser(): Promise<{ userId: string }> {
    const result = (await auth.api.createUser({
        body: {
            email: `${uniq('user')}@example.com`,
            password: TEST_PASSWORD,
            name: 'Regular User',
            role: 'user',
            data: { emailVerified: true },
        },
    })) as { user: { id: string } };
    return { userId: result.user.id };
}

function postInternalOrg(body: unknown, key = SERVICE_KEY) {
    return internalJsonRequest('/internal/org', body, key);
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('POST /internal/org', () => {
    describe('authentication', () => {
        it('returns 401 when the service key is missing', async () => {
            const res = await app.request('/internal/org', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ name: 'Acme', slug: 'acme.com', userId: 'x' }),
            });
            expect(res.status).toBe(401);
        });

        it('returns 401 when the service key is wrong', async () => {
            const res = await postInternalOrg(
                { name: 'Acme', slug: 'acme.com', userId: 'x' },
                'wrong-key-that-is-definitely-not-valid'
            );
            expect(res.status).toBe(401);
        });
    });

    describe('request body validation', () => {
        it('returns 400 for malformed JSON', async () => {
            const res = await app.request('/internal/org', {
                method: 'POST',
                headers: buildInternalHeaders(),
                body: 'not-json',
            });
            expect(res.status).toBe(400);
        });

        it.each([
            { name: 'name is missing', body: { slug: 'acme.com', userId: 'x' }, field: 'name' },
            { name: 'slug is missing', body: { name: 'Acme', userId: 'x' }, field: 'slug' },
            { name: 'userId is missing', body: { name: 'Acme', slug: 'acme.com' }, field: 'userId' },
        ])('returns 400 when $name', async ({ body, field }) => {
            const res = await postInternalOrg(body);
            expect(res.status).toBe(400);
            const payload = (await res.json()) as { error: unknown };
            expect(payload.error).toHaveProperty(field);
        });
    });

    describe('user validation', () => {
        it('returns 404 when the userId does not exist', async () => {
            const res = await postInternalOrg({
                name: 'Ghost Org',
                slug: uniq('ghost.acme.com'),
                userId: 'non-existent-user-id',
            });
            expect(res.status).toBe(404);
            const body = (await res.json()) as { error: string };
            expect(body.error).toMatch(/not found/i);
        });

        it('returns 403 when the user is not an admin', async () => {
            const { userId } = await createRegularUser();
            const res = await postInternalOrg({
                name: 'Forbidden Org',
                slug: uniq('forbidden.acme.com'),
                userId,
            });
            expect(res.status).toBe(403);
            const body = (await res.json()) as { error: string };
            expect(body.error).toMatch(/admin/i);
        });
    });

    describe('slug normalization', () => {
        it('strips the port from slug before storing', async () => {
            const { userId } = await createAdminUser();
            const res = await postInternalOrg({
                name: uniq('Port Org'),
                slug: 'tenant.acme.com:443',
                userId,
            });
            expect(res.status).toBe(200);
            const body = (await res.json()) as { ok: boolean; orgId: string; slug: string };
            expect(body.ok).toBe(true);
            expect(body.slug).toBe('tenant.acme.com');
        });

        it('strips the scheme from slug before storing', async () => {
            const { userId } = await createAdminUser();
            const res = await postInternalOrg({
                name: uniq('Scheme Org'),
                slug: 'https://scheme.acme.com',
                userId,
            });
            expect(res.status).toBe(200);
            const body = (await res.json()) as { ok: boolean; orgId: string; slug: string };
            expect(body.ok).toBe(true);
            expect(body.slug).toBe('scheme.acme.com');
        });

        it('lowercases the slug', async () => {
            const { userId } = await createAdminUser();
            const res = await postInternalOrg({
                name: uniq('Case Org'),
                slug: 'Case.Acme.COM',
                userId,
            });
            expect(res.status).toBe(200);
            const body = (await res.json()) as { ok: boolean; orgId: string; slug: string };
            expect(body.ok).toBe(true);
            expect(body.slug).toBe('case.acme.com');
        });
    });

    describe('successful creation', () => {
        it('creates an org and returns orgId and normalized slug', async () => {
            const { userId } = await createAdminUser();
            const slug = uniq('app.neworg.com');

            const res = await postInternalOrg({ name: 'New Org', slug, userId });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { ok: boolean; orgId: string; slug: string };
            expect(body.ok).toBe(true);
            expect(typeof body.orgId).toBe('string');
            expect(body.orgId.length).toBeGreaterThan(0);
            expect(body.slug).toBe(slug);
        });

        it('creates an org with optional logo and metadata', async () => {
            const { userId } = await createAdminUser();

            const res = await postInternalOrg({
                name: uniq('Rich Org'),
                slug: uniq('rich.acme.com'),
                userId,
                logo: 'https://acme.com/logo.png',
                metadata: { plan: 'pro', tier: 1 },
            });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { ok: boolean; orgId: string; slug: string };
            expect(body.ok).toBe(true);
            expect(typeof body.orgId).toBe('string');
        });

        it('the created org is resolvable via the Better Auth org API', async () => {
            const { userId, token } = await createAdminUser();
            const slug = uniq('resolve.acme.com');

            const createRes = await postInternalOrg({ name: 'Resolvable Org', slug, userId });
            expect(createRes.status).toBe(200);
            const { orgId } = (await createRes.json()) as { orgId: string; slug: string; ok: boolean };

            // get-full-organization requires the org to be active in the session.
            await app.request('/api/auth/organization/set-active', {
                method: 'POST',
                headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
                body: JSON.stringify({ organizationId: orgId }),
            });

            const fullOrgRes = await app.request(
                `/api/auth/organization/get-full-organization?organizationId=${orgId}`,
                { headers: { authorization: `Bearer ${token}` } }
            );
            expect(fullOrgRes.status).toBe(200);
            const org = (await fullOrgRes.json()) as {
                id: string;
                slug: string;
                members: Array<{ userId: string; role: string }>;
            };
            expect(org.id).toBe(orgId);
            expect(org.slug).toBe(slug);
            const ownerMember = org.members.find((m) => m.userId === userId);
            expect(ownerMember?.role).toBe('owner');
        });
    });
});
