import { randomUUID, timingSafeEqual } from 'node:crypto';
import { Hono } from 'hono';
import type { Pool } from 'pg';
import { z } from 'zod';
import { env } from '../lib/env.js';
import { normalizeHost } from '../lib/host.js';

const verifyBodySchema = z.object({
    token: z.string().min(1, 'token is required').max(4096, 'token is too large'),
});

const oauthConfigBodySchema = z.object({
    orgId: z.string().min(1),
    provider: z.enum(['google', 'github']),
    clientId: z.string().min(1),
    clientSecret: z.string().min(1),
});

const createOrgBodySchema = z.object({
    name: z.string().min(1, 'name is required').max(255),
    // slug must equal the tenant's host — it is the key used by auto-bind and
    // the tenant Google OAuth plugin to resolve the org from X-Forwarded-Host.
    // Accepts any host-like string; normalizeHost strips ports/schemes and
    // lowercases before storage so "localhost:3001" and "App.Acme.Com" both work.
    slug: z.string().min(1, 'slug is required').max(255),
    userId: z.string().min(1, 'userId is required'),
    logo: z.string().url().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Minimal structural interface required by createInternalRouter.
 * Using a duck type keeps the function compatible with both the production
 * auth instance (typeof auth) and the test auth instance from getTestInstance.
 */
export interface AuthLike {
    api: {
        getSession: (opts: { headers: Headers }) => Promise<unknown>;
        getActiveMemberRole?: (opts: { headers: Headers }) => Promise<unknown>;
        createOrganization?: (opts: {
            body: {
                name: string;
                slug: string;
                userId: string;
                logo?: string;
                metadata?: Record<string, unknown>;
            };
        }) => Promise<unknown>;
    };
}

interface SessionPayload {
    user: { id: string };
    session: Record<string, unknown>;
}

interface VerifyTokenResult {
    valid: boolean;
    userId?: string;
    orgId: string | null;
    role: string | null;
}

interface UpsertOAuthConfigInput {
    orgId: string;
    provider: 'google' | 'github';
    clientId: string;
    clientSecret: string;
}

interface CreateOrganizationInput {
    name: string;
    slug: string;
    userId: string;
    logo?: string;
    metadata?: Record<string, unknown>;
}

export interface InternalRoutesDeps {
    isAuthorizedServiceKey: (candidate: string) => boolean;
    getSessionByToken: (token: string) => Promise<SessionPayload | null>;
    getActiveMemberRoleByToken: (token: string) => Promise<string | null>;
    createOrganization?: (input: CreateOrganizationInput) => Promise<{ id: string; slug: string } | null>;
    findUserRole?: (userId: string) => Promise<string | null>;
    upsertOAuthConfig?: (input: UpsertOAuthConfigInput) => Promise<void>;
    deleteOAuthConfig?: (orgId: string, provider: UpsertOAuthConfigInput['provider']) => Promise<void>;
}

const internalServiceKeys = [
    ...(env.AUTH_SERVICE_API_KEY ? [{ id: 'legacy', key: env.AUTH_SERVICE_API_KEY }] : []),
    ...env.AUTH_SERVICE_API_KEYS,
];

function secureStringEquals(a: string, b: string): boolean {
    const aBuffer = Buffer.from(a);
    const bBuffer = Buffer.from(b);

    if (aBuffer.length !== bBuffer.length) return false;
    return timingSafeEqual(aBuffer, bBuffer);
}

function isAuthorizedServiceKey(candidate: string): boolean {
    for (const service of internalServiceKeys) {
        if (secureStringEquals(candidate, service.key)) {
            return true;
        }
    }

    return false;
}

function extractBearerToken(authorizationHeader?: string): string {
    if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) return '';
    return authorizationHeader.slice(7);
}

function guardInternalServiceRequest(
    authorizationHeader: string | undefined,
    deps: InternalRoutesDeps,
    body: { error: string } | { valid: false; error: string }
): Response | null {
    const serviceKey = extractBearerToken(authorizationHeader);
    if (!serviceKey || !deps.isAuthorizedServiceKey(serviceKey)) {
        return Response.json(body, { status: 401 });
    }

    return null;
}

function parseJsonBody<T>(
    rawBody: unknown,
    schema: z.ZodSchema<T>
): { ok: true; data: T } | { ok: false; error: unknown } {
    const parsed = schema.safeParse(rawBody);
    if (!parsed.success) {
        return { ok: false, error: parsed.error.flatten().fieldErrors };
    }

    return { ok: true, data: parsed.data };
}

async function verifySessionToken(deps: InternalRoutesDeps, token: string): Promise<VerifyTokenResult> {
    const sessionData = await deps.getSessionByToken(token);
    if (!sessionData?.user) {
        return { valid: false, orgId: null, role: null };
    }

    const orgId = (sessionData.session.activeOrganizationId as string | null | undefined) ?? null;
    let role: string | null = null;

    if (orgId) {
        const sessionRole = sessionData.session.activeOrganizationRole;
        role = typeof sessionRole === 'string' ? sessionRole : null;

        if (!role) {
            role = await deps.getActiveMemberRoleByToken(token);
        }
    }

    return {
        valid: true,
        userId: sessionData.user.id,
        orgId,
        role,
    };
}

function createDefaultDeps(auth: AuthLike, pool?: Pool): InternalRoutesDeps {
    return {
        isAuthorizedServiceKey,
        getSessionByToken: async (token) => {
            const raw = await auth.api.getSession({
                headers: new Headers({ authorization: `Bearer ${token}` }),
            });
            return raw as SessionPayload | null;
        },
        getActiveMemberRoleByToken: async (token) => {
            if (!auth.api.getActiveMemberRole) return null;

            try {
                const activeMemberRole = (await auth.api.getActiveMemberRole({
                    headers: new Headers({ authorization: `Bearer ${token}` }),
                })) as { role?: unknown } | null;
                return typeof activeMemberRole?.role === 'string' ? activeMemberRole.role : null;
            } catch {
                return null;
            }
        },
        ...(auth.api.createOrganization && {
            createOrganization: async (input: CreateOrganizationInput) => {
                const org = (await auth.api.createOrganization!({
                    body: {
                        name: input.name,
                        slug: input.slug,
                        userId: input.userId,
                        ...(input.logo && { logo: input.logo }),
                        ...(input.metadata && { metadata: input.metadata }),
                    },
                })) as { id: string; slug: string } | null;
                return org;
            },
        }),
        ...(pool && {
            findUserRole: async (userId: string) => {
                const userRow = await pool.query<{ role: string | null }>(
                    'SELECT role FROM "user" WHERE id = $1 LIMIT 1',
                    [userId]
                );
                return userRow.rows[0]?.role ?? null;
            },
            upsertOAuthConfig: async ({ orgId, provider, clientId, clientSecret }: UpsertOAuthConfigInput) => {
                await pool.query(
                    `
                    WITH deleted AS (
                        DELETE FROM tenant_oauth_config
                        WHERE "orgId" = $1 AND provider = $2
                        RETURNING 1
                    )
                    INSERT INTO tenant_oauth_config (id, "orgId", provider, "clientId", "clientSecret", "createdAt", "updatedAt")
                    VALUES ($3, $1, $2, $4, $5, NOW(), NOW())
                    `,
                    [orgId, provider, randomUUID(), clientId, clientSecret]
                );
            },
            deleteOAuthConfig: async (orgId: string, provider: UpsertOAuthConfigInput['provider']) => {
                await pool.query('DELETE FROM tenant_oauth_config WHERE "orgId" = $1 AND provider = $2', [
                    orgId,
                    provider,
                ]);
            },
        }),
    };
}

/**
 * Creates the /internal/* router for cluster-internal endpoints.
 *
 * Accepts the auth instance and pool as parameters so that integration tests
 * can inject test doubles without touching the global module state.
 */
export function createInternalRouter(auth: AuthLike, pool?: Pool, depsOverride?: Partial<InternalRoutesDeps>): Hono {
    const router = new Hono();
    const deps: InternalRoutesDeps = {
        ...createDefaultDeps(auth, pool),
        ...(depsOverride ?? {}),
    };

    /**
     * POST /internal/verify
     *
     * Validates a user session token or API key on behalf of internal services.
     * The caller must authenticate with one configured internal service key.
     */
    router.post('/verify', async (c) => {
        const authGuardResponse = guardInternalServiceRequest(c.req.header('authorization'), deps, {
            valid: false,
            error: 'Unauthorized',
        });
        if (authGuardResponse) return authGuardResponse;

        let rawBody: unknown;
        try {
            rawBody = await c.req.json();
        } catch {
            return c.json({ valid: false, error: 'Invalid JSON body' }, 400);
        }

        const parsed = parseJsonBody(rawBody, verifyBodySchema);
        if (!parsed.ok) {
            return c.json({ valid: false, error: parsed.error }, 400);
        }

        try {
            const result = await verifySessionToken(deps, parsed.data.token);
            if (!result.valid) {
                return c.json({ valid: false });
            }

            return c.json({
                valid: true,
                userId: result.userId,
                orgId: result.orgId,
                role: result.role,
            });
        } catch {
            return c.json({ valid: false });
        }
    });

    /**
     * POST /internal/org
     *
     * Creates a new organisation via Better Auth's organisation plugin on behalf
     * of an internal service. The `userId` becomes the owner/first member.
     */
    router.post('/org', async (c) => {
        const authGuardResponse = guardInternalServiceRequest(c.req.header('authorization'), deps, {
            error: 'Unauthorized',
        });
        if (authGuardResponse) return authGuardResponse;

        if (!deps.createOrganization) {
            return c.json({ error: 'Organization plugin not enabled' }, 503);
        }

        let rawBody: unknown;
        try {
            rawBody = await c.req.json();
        } catch {
            return c.json({ error: 'Invalid JSON body' }, 400);
        }

        const parsed = parseJsonBody(rawBody, createOrgBodySchema);
        if (!parsed.ok) {
            return c.json({ error: parsed.error }, 400);
        }

        const { name, slug: rawSlug, userId, logo, metadata } = parsed.data;
        const slug = normalizeHost(rawSlug);
        if (!slug) {
            return c.json({ error: 'slug resolves to an empty hostname after normalization' }, 400);
        }

        if (!deps.findUserRole) {
            return c.json({ error: 'Database pool not configured' }, 503);
        }

        try {
            const userRole = await deps.findUserRole(userId);
            if (!userRole) {
                return c.json({ error: 'User not found' }, 404);
            }
            if (userRole !== 'admin') {
                return c.json({ error: 'User does not have admin role' }, 403);
            }
        } catch (err) {
            console.error('Failed to verify user role:', err);
            return c.json({ error: 'Failed to verify user role' }, 500);
        }

        try {
            const org = await deps.createOrganization({
                name,
                slug,
                userId,
                ...(logo && { logo }),
                ...(metadata && { metadata }),
            });

            if (!org) {
                return c.json({ error: 'Failed to create organization' }, 500);
            }

            return c.json({ ok: true, orgId: org.id, slug: org.slug });
        } catch (err) {
            console.error('Failed to create organization:', err);
            return c.json({ error: 'Failed to create organization' }, 500);
        }
    });

    /**
     * POST /internal/oauth-config
     *
     * Upserts OAuth provider credentials (client ID + secret) for an org.
     */
    router.post('/oauth-config', async (c) => {
        const authGuardResponse = guardInternalServiceRequest(c.req.header('authorization'), deps, {
            error: 'Unauthorized',
        });
        if (authGuardResponse) return authGuardResponse;

        if (!deps.upsertOAuthConfig) {
            return c.json({ error: 'Database pool not configured' }, 503);
        }

        let rawBody: unknown;
        try {
            rawBody = await c.req.json();
        } catch {
            return c.json({ error: 'Invalid JSON body' }, 400);
        }

        const parsed = parseJsonBody(rawBody, oauthConfigBodySchema);
        if (!parsed.ok) {
            return c.json({ error: parsed.error }, 400);
        }

        try {
            await deps.upsertOAuthConfig(parsed.data);
            return c.json({ ok: true });
        } catch (err) {
            console.error('Failed to upsert oauth config:', err);
            return c.json({ error: 'Failed to save OAuth configuration' }, 500);
        }
    });

    /**
     * DELETE /internal/oauth-config/:orgId/:provider
     *
     * Removes OAuth credentials for the given org + provider.
     */
    router.delete('/oauth-config/:orgId/:provider', async (c) => {
        const authGuardResponse = guardInternalServiceRequest(c.req.header('authorization'), deps, {
            error: 'Unauthorized',
        });
        if (authGuardResponse) return authGuardResponse;

        if (!deps.deleteOAuthConfig) {
            return c.json({ error: 'Database pool not configured' }, 503);
        }

        const { orgId, provider: rawProvider } = c.req.param();

        const validProvider = oauthConfigBodySchema.shape.provider.safeParse(rawProvider);
        if (!validProvider.success) {
            return c.json({ error: `Unsupported provider: ${rawProvider}` }, 400);
        }
        const provider = validProvider.data;

        try {
            await deps.deleteOAuthConfig(orgId, provider);
            return c.json({ ok: true });
        } catch (err) {
            console.error('Failed to delete oauth config:', err);
            return c.json({ error: 'Failed to delete OAuth configuration' }, 500);
        }
    });

    return router;
}
