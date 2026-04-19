/**
 * Shared test helpers for integration tests.
 *
 * Every helper imports `app` and `auth` from the production singletons so it
 * exercises the real stack against the Testcontainers database that is spun up
 * by `vitest.global-setup.ts`.
 */

import { expect } from 'vitest';
import { app } from '../../app.js';
import { auth } from '../../auth.js';
import { env } from '../../lib/env.js';
import { sentOtps } from '../../lib/sms.js';

/** Origin header required by Better Auth CSRF when `Sec-Fetch-*` headers are present (e.g. Node 22 fetch). */
const TEST_REQUEST_ORIGIN = new URL(env.BETTER_AUTH_URL).origin;

/** Auto-incrementing counter used to vend unique IPs for `createUserWithToken`. */
let _userIpCounter = 1;
function nextUserIp(): string {
    const n = _userIpCounter++;
    return `10.99.${Math.floor(n / 256) % 256}.${n % 256}`;
}

export const SERVICE_KEY = process.env.AUTH_SERVICE_API_KEY as string;

export function buildPublicAuthHeaders(options?: { ip?: string; host?: string }): Record<string, string> {
    const headers: Record<string, string> = {
        'content-type': 'application/json',
        'x-forwarded-for': options?.ip ?? nextUserIp(),
        origin: TEST_REQUEST_ORIGIN,
    };
    if (options?.host) {
        headers['x-forwarded-host'] = options.host;
    }
    return headers;
}

export function buildInternalHeaders(serviceKey = SERVICE_KEY): Record<string, string> {
    return {
        authorization: `Bearer ${serviceKey}`,
        'content-type': 'application/json',
    };
}

export function internalJsonRequest(path: string, body: unknown, serviceKey = SERVICE_KEY): Promise<Response> {
    return app.request(path, {
        method: 'POST',
        headers: buildInternalHeaders(serviceKey),
        body: JSON.stringify(body),
    });
}

// ---------------------------------------------------------------------------
// User / session helpers
// ---------------------------------------------------------------------------

/**
 * Creates a user via the server-side admin API (bypasses `disableSignUp`) and
 * signs in via HTTP to obtain a real bearer token.
 */
export async function createUserWithToken(
    email: string,
    password = 'SecureTestPass123!',
    ip?: string
): Promise<{ token: string; userId: string }> {
    await auth.api.createUser({
        body: {
            email,
            password,
            name: 'Test User',
            role: 'user',
            // Admin-created users default to unverified; sign-in would otherwise return 403.
            data: { emailVerified: true },
        },
    });

    const signInRes = await app.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: buildPublicAuthHeaders({ ip }),
        body: JSON.stringify({ email, password }),
    });

    expect(signInRes.status).toBe(200);
    const body = (await signInRes.json()) as { token: string; user: { id: string } };
    return { token: body.token, userId: body.user.id };
}

/**
 * Signs up a brand-new user via the public HTTP endpoint (uses email + password
 * self-registration which is now enabled).  Returns the session token and user ID.
 */
export async function signUpViaEmail(
    email: string,
    password = 'SecureTestPass123!',
    host?: string,
    ip = '10.0.99.2'
): Promise<{ token: string; userId: string }> {
    const res = await app.request('/api/auth/sign-up/email', {
        method: 'POST',
        headers: buildPublicAuthHeaders({ ip, host }),
        body: JSON.stringify({ email, password, name: 'New User' }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { token: string; user: { id: string } };
    return { token: body.token, userId: body.user.id };
}

/**
 * Signs in an existing user via the public HTTP endpoint.
 */
export async function signInViaEmail(
    email: string,
    password = 'SecureTestPass123!',
    host?: string,
    ip = '10.0.99.3'
): Promise<{ token: string; userId: string }> {
    const res = await app.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: buildPublicAuthHeaders({ ip, host }),
        body: JSON.stringify({ email, password }),
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { token: string; user: { id: string } };
    return { token: body.token, userId: body.user.id };
}

/**
 * Sends an OTP to `phoneNumber` and verifies it, returning the session token.
 * In non-production, the sent code is captured from `sentOtps`.
 */
export async function signInViaOtp(phoneNumber: string, host?: string, ip = '10.0.99.4'): Promise<string> {
    const headers = buildPublicAuthHeaders({ ip, host });

    await app.request('/api/auth/phone-number/send-otp', {
        method: 'POST',
        headers,
        body: JSON.stringify({ phoneNumber }),
    });

    const otp = sentOtps.findLast((entry) => entry.phoneNumber === phoneNumber)?.code;
    expect(otp).toBeDefined();

    const verifyRes = await app.request('/api/auth/phone-number/verify', {
        method: 'POST',
        headers,
        body: JSON.stringify({ phoneNumber, code: otp }),
    });

    expect(verifyRes.status).toBe(200);
    const body = (await verifyRes.json()) as { token: string };
    return body.token;
}

// ---------------------------------------------------------------------------
// Organisation helpers
// ---------------------------------------------------------------------------

/**
 * Creates an organisation via the server-side admin API.
 * The supplied `ownerUserId` becomes the org owner (role: `owner`).
 */
export async function createOrg(
    name: string,
    slug: string,
    ownerUserId: string
): Promise<{ id: string; name: string; slug: string }> {
    const org = await auth.api.createOrganization({
        body: { name, slug, userId: ownerUserId },
    });
    return org as { id: string; name: string; slug: string };
}

// ---------------------------------------------------------------------------
// Internal verify helper
// ---------------------------------------------------------------------------

export interface VerifyResult {
    valid: boolean;
    userId?: string | null;
    orgId: string | null;
    role: string | null;
}

/**
 * Calls `POST /internal/verify` with `token` and returns the parsed body.
 */
export async function verifyInternalToken(token: string): Promise<VerifyResult> {
    const res = await internalJsonRequest('/internal/verify', { token });

    expect(res.status).toBe(200);
    return (await res.json()) as VerifyResult;
}

// ---------------------------------------------------------------------------
// OAuth config helpers
// ---------------------------------------------------------------------------

/**
 * Upserts per-org Google OAuth credentials via the internal admin API.
 */
export async function upsertGoogleConfig(orgId: string, clientId: string, clientSecret: string): Promise<void> {
    const res = await internalJsonRequest('/internal/oauth-config', {
        orgId,
        provider: 'google',
        clientId,
        clientSecret,
    });
    expect(res.status).toBe(200);
}

/**
 * Deletes per-org Google OAuth credentials via the internal admin API.
 */
export async function deleteGoogleConfig(orgId: string): Promise<void> {
    const res = await app.request(`/internal/oauth-config/${orgId}/google`, {
        method: 'DELETE',
        headers: { authorization: `Bearer ${SERVICE_KEY}` },
    });
    expect(res.status).toBe(200);
}
