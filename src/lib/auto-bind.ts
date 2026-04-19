import type { Pool } from 'pg';
import { AUTO_BIND_PATHS, GUARD_EXCLUDED_PATHS } from './auth-constants.js';
import { env } from './env.js';
import { normalizeHost, resolveRequestHost } from './host.js';

export { AUTO_BIND_PATHS, GUARD_EXCLUDED_PATHS };

/**
 * Module-level skip list built once from the `SKIP_AUTO_BIND_ORGS` environment
 * variable. Any other host auto-binds to an organisation whose name/slug
 * matches the normalised request hostname.
 */
export const skipAutoBindHosts = new Set(env.SKIP_AUTO_BIND_ORGS);

/**
 * Minimal interface for the Better Auth API methods needed by auto-bind.
 * Typed as a duck type so both the production auth instance and test doubles work.
 */
export interface AuthApiLike {
    addMember(opts: {
        body: { organizationId: string; userId: string; role: 'member' | 'admin' | 'owner' };
    }): Promise<unknown>;
    setActiveOrganization(opts: {
        headers: Headers;
        body: { organizationId: string };
        asResponse: true;
    }): Promise<Response>;
}

/**
 * Copies Set-Cookie headers from `extra` into a clone of `base`.
 * Used to merge the updated-session cookie from setActiveOrganization into the
 * original auth response without re-reading the (already-consumed) body stream.
 */
export function mergeSetCookieHeaders(base: Response, extra: Headers): Response {
    const headers = new Headers(base.headers);
    const extraHeaders = extra as Headers & { getSetCookie?: () => string[] };
    const cookies = extraHeaders.getSetCookie?.() ?? [];

    if (cookies.length > 0) {
        for (const cookie of cookies) {
            headers.append('set-cookie', cookie);
        }
    } else {
        const fallbackCookie = extra.get('set-cookie');
        if (fallbackCookie) {
            headers.append('set-cookie', fallbackCookie);
        }
    }

    return new Response(base.body, {
        status: base.status,
        statusText: base.statusText,
        headers,
    });
}

/**
 * Returns true when the error message indicates the user is already a member of
 * the org.  Better Auth throws this string when a duplicate member insert is
 * attempted, so we can safely swallow it and continue.
 */
export function isAlreadyMemberError(err: unknown): boolean {
    if (err instanceof Error) {
        return err.message.toLowerCase().includes('already a member');
    }
    return false;
}

const ORG_SLUG_CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface OrgSlugCacheEntry {
    orgId: string | null;
    expiresAt: number;
}

const orgSlugCache = new Map<string, OrgSlugCacheEntry>();

/**
 * Looks up an organisation by its slug (case-insensitive).
 * Slug has a unique constraint so this is unambiguous.
 * Results are cached in-process for 10 minutes to avoid a DB round-trip
 * on every auth request.
 */
export async function findOrganizationIdBySlug(pool: Pool, slug: string): Promise<string | null> {
    const key = slug.toLowerCase();
    const cached = orgSlugCache.get(key);
    if (cached && cached.expiresAt > Date.now()) {
        return cached.orgId;
    }

    const result = await pool.query<{ id: string }>(
        'SELECT id FROM organization WHERE LOWER(slug) = LOWER($1) LIMIT 1',
        [slug]
    );
    const orgId = result.rows[0]?.id ?? null;
    orgSlugCache.set(key, { orgId, expiresAt: Date.now() + ORG_SLUG_CACHE_TTL_MS });
    return orgId;
}

/** Clears the org slug cache. Exposed for use in tests. */
export function clearOrgSlugCache(): void {
    orgSlugCache.clear();
}

/**
 * Pre-flight guard for all tenant-facing auth requests.
 *
 * Returns a 403 Response when the request carries an explicit
 * `X-Forwarded-Host` header that does not match any registered org slug,
 * or `null` to let the request proceed.
 *
 * The check is intentionally scoped to `X-Forwarded-Host` only so that
 * direct internal calls (which arrive without that header) are never blocked.
 * All tenant-facing requests pass through a reverse proxy that always sets it.
 *
 * OAuth provider callback paths are excluded because the redirect arrives at
 * the auth service's own domain, not the tenant's domain.
 */
export async function requireRegisteredHost(
    pool: Pool,
    request: Request,
    skippedHosts: Set<string> = skipAutoBindHosts
): Promise<Response | null> {
    const path = new URL(request.url).pathname;
    if (GUARD_EXCLUDED_PATHS.has(path)) return null;

    const fwdHostRaw = request.headers.get('x-forwarded-host');
    if (!fwdHostRaw) {
        if (env.NODE_ENV === 'production') {
            throw new Error('X-Forwarded-Host header is required in production');
        }
        return null;
    }

    const host = normalizeHost(fwdHostRaw);
    if (!host) return null;
    if (skippedHosts.has(host)) return null;

    const orgId = await findOrganizationIdBySlug(pool, host);
    if (orgId) return null;

    return new Response(JSON.stringify({ error: `Tenant not registered for this host: ${host}` }), {
        status: 403,
        headers: { 'content-type': 'application/json' },
    });
}

/**
 * Core org-binding helper — call this when you already have the user ID, session
 * token, and org ID.  Adds the user as a member (idempotent) and sets the org as
 * their active organisation.  Returns the Set-Cookie headers from
 * setActiveOrganization so the caller can merge them into the outgoing response.
 *
 * Returns `null` if the set-active call fails so the caller can decide whether
 * to surface the error or continue with an unbound session.
 */
export async function bindUserToOrg(
    authApi: AuthApiLike,
    { orgId, userId, sessionToken }: { orgId: string; userId: string; sessionToken: string }
): Promise<Headers | null> {
    try {
        await authApi.addMember({
            body: { organizationId: orgId, userId, role: 'member' as const },
        });
    } catch (err) {
        if (!isAlreadyMemberError(err)) {
            throw err;
        }
    }

    const setActiveResponse = await authApi.setActiveOrganization({
        headers: new Headers({ authorization: `Bearer ${sessionToken}` }),
        body: { organizationId: orgId },
        asResponse: true,
    });

    if (!setActiveResponse.ok) {
        console.warn(`Auto-bind: setActiveOrganization failed (status: ${setActiveResponse.status})`);
        return null;
    }

    return setActiveResponse.headers;
}

/**
 * Intercepts a completed auth response (from sign-in/email, sign-up/email, or
 * phone-number/verify) and transparently adds the user to the org whose slug
 * matches the request host, setting it as their active organisation.
 *
 * No-ops when:
 *  - no org slug matches the request host
 *  - the response is not OK (e.g. wrong password)
 *  - the response body does not contain a `token` and `user.id`
 *
 * On any binding error the original response is returned unchanged so the
 * sign-in still succeeds — a broken auto-bind should never block a user.
 */
export async function autoBindAfterAuth(
    authApi: AuthApiLike,
    pool: Pool,
    request: Request,
    response: Response,
    skippedHosts: Set<string> = skipAutoBindHosts
): Promise<Response> {
    if (request.method !== 'POST' || !AUTO_BIND_PATHS.has(new URL(request.url).pathname)) {
        return response;
    }

    if (!response.ok) {
        return response;
    }

    const host = resolveRequestHost(request);
    if (!host) return response;
    if (skippedHosts.has(host)) return response;

    const body = (await response
        .clone()
        .json()
        .catch(() => null)) as {
        token?: unknown;
        user?: { id?: unknown };
    } | null;

    const sessionToken = typeof body?.token === 'string' ? body.token : null;
    const userId = typeof body?.user?.id === 'string' ? body.user.id : null;
    if (!sessionToken || !userId) return response;

    try {
        const orgId = await findOrganizationIdBySlug(pool, host);
        if (!orgId) {
            // Should normally be unreachable — requireRegisteredHost guards this earlier.
            console.warn(`Auto-bind skipped: org matching host "${host}" was not found`);
            return response;
        }

        const extraHeaders = await bindUserToOrg(authApi, { orgId, userId, sessionToken });
        if (!extraHeaders) return response;

        return mergeSetCookieHeaders(response, extraHeaders);
    } catch (err) {
        console.error(`Auto-bind failed for host "${host}":`, err);
        return response;
    }
}
