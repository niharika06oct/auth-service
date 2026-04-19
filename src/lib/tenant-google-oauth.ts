import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { BetterAuthPlugin } from 'better-auth';
import { APIError } from 'better-auth';
import { createAuthEndpoint } from 'better-auth/api';
import { setSessionCookie } from 'better-auth/cookies';
import * as z from 'zod';
import { findOrganizationIdBySlug } from './auto-bind.js';
import { resolveRequestHost } from './host.js';

const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_USERINFO_URL = 'https://www.googleapis.com/oauth2/v3/userinfo';
const GOOGLE_SCOPES = 'openid email profile';
const STATE_TTL_MS = 10 * 60 * 1000; // 10 minutes

interface GoogleCredentials {
    clientId: string;
    clientSecret: string;
}

interface GoogleTokenResponse {
    access_token: string;
    id_token?: string;
    expires_in?: number;
    scope?: string;
    token_type?: string;
    error?: string;
}

interface GoogleProfile {
    sub: string;
    email: string;
    name?: string;
    picture?: string;
    email_verified?: boolean;
}

interface OAuthStatePayload {
    orgId: string | null;
    callbackURL: string;
    codeVerifier: string;
}

interface OAuthUserResult {
    user: { id: string; email: string; name: string; image?: string | null };
    linkedAccount: { id: string };
}

// biome-ignore lint/suspicious/noExplicitAny: Better Auth adapters are intentionally opaque
interface BetterAuthContextAdapters {
    adapter: any;
    internalAdapter: any;
}

export interface TenantOAuthDeps {
    now: () => number;
    fetch: typeof fetch;
    createState: () => string;
    createCodeVerifier: () => string;
}

/**
 * Options for the `tenantGoogleOAuth` plugin.
 */
export interface TenantGoogleOAuthOptions {
    /**
     * pg Pool used to look up organisation IDs by slug.
     * The plugin uses the pool only for this query so it is not coupled to any
     * specific ORM.
     */
    pool: import('pg').Pool;
    /**
     * Platform-level Google client ID used when no per-org config exists.
     * Falls back to the `GOOGLE_CLIENT_ID` env var when omitted.
     */
    fallbackClientId?: string;
    /**
     * Platform-level Google client secret used when no per-org config exists.
     */
    fallbackClientSecret?: string;
    /**
     * Optional dependency overrides for tests.
     */
    deps?: Partial<TenantOAuthDeps>;
}

/** Decodes a Google ID token JWT payload without verifying the signature. */
function decodeIdTokenPayload(idToken: string): GoogleProfile {
    const parts = idToken.split('.');
    if (parts.length !== 3 || !parts[1]) {
        throw new Error('Invalid ID token format');
    }
    const json = Buffer.from(parts[1], 'base64url').toString('utf-8');
    return JSON.parse(json) as GoogleProfile;
}

/** Generates a PKCE code verifier (random base64url string). */
function generateCodeVerifier(): string {
    return randomBytes(32).toString('base64url');
}

/** Derives the PKCE code challenge from a verifier using S256. */
function generateCodeChallenge(verifier: string): string {
    return createHash('sha256').update(verifier).digest('base64url');
}

function stateIdentifier(state: string): string {
    return `google-oauth-state:${state}`;
}

function toAccessTokenExpiry(expiresInSeconds: number | undefined, deps: TenantOAuthDeps): Date | undefined {
    if (!expiresInSeconds) return undefined;
    return new Date(deps.now() + expiresInSeconds * 1000);
}

function missingGoogleConfigError(): APIError {
    return new APIError('BAD_REQUEST', {
        message:
            'Google sign-in is not configured for this tenant. ' +
            'Register your Google OAuth credentials via the admin API.',
    });
}

function getAdapters(ctxContext: unknown): BetterAuthContextAdapters {
    const context = ctxContext as BetterAuthContextAdapters;
    return {
        adapter: context.adapter,
        internalAdapter: context.internalAdapter,
    };
}

async function getCredentials(
    // biome-ignore lint/suspicious/noExplicitAny: internal Better Auth adapter type
    adapter: any,
    orgId: string | null,
    fallbackClientId?: string,
    fallbackClientSecret?: string
): Promise<GoogleCredentials> {
    if (orgId) {
        const config = (await adapter.findOne({
            model: 'tenantOAuthConfig',
            where: [
                { field: 'orgId', value: orgId },
                { field: 'provider', value: 'google' },
            ],
        })) as { clientId: string; clientSecret: string } | null;

        if (config) {
            return { clientId: config.clientId, clientSecret: config.clientSecret };
        }
    }

    if (fallbackClientId && fallbackClientSecret) {
        return { clientId: fallbackClientId, clientSecret: fallbackClientSecret };
    }

    throw missingGoogleConfigError();
}

async function saveOAuthState(
    // biome-ignore lint/suspicious/noExplicitAny: internal Better Auth adapter type
    internalAdapter: any,
    state: string,
    payload: OAuthStatePayload,
    deps: TenantOAuthDeps
): Promise<void> {
    await internalAdapter.createVerificationValue({
        identifier: stateIdentifier(state),
        value: JSON.stringify(payload),
        expiresAt: new Date(deps.now() + STATE_TTL_MS),
    });
}

async function consumeOAuthState(
    // biome-ignore lint/suspicious/noExplicitAny: internal Better Auth adapter type
    internalAdapter: any,
    state: string,
    deps: TenantOAuthDeps
): Promise<OAuthStatePayload> {
    const stateRecord = (await internalAdapter.findVerificationValue(stateIdentifier(state))) as {
        value: string;
        expiresAt: Date | string;
    } | null;

    if (!stateRecord || new Date(stateRecord.expiresAt).getTime() < deps.now()) {
        throw new APIError('BAD_REQUEST', {
            message: 'Invalid or expired OAuth state',
        });
    }

    await internalAdapter.deleteVerificationByIdentifier(stateIdentifier(state));
    return JSON.parse(stateRecord.value) as OAuthStatePayload;
}

async function exchangeGoogleAuthorizationCode(
    deps: TenantOAuthDeps,
    creds: GoogleCredentials,
    code: string,
    codeVerifier: string,
    redirectURI: string
): Promise<GoogleTokenResponse> {
    const tokenRes = await deps.fetch(GOOGLE_TOKEN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
            code,
            client_id: creds.clientId,
            client_secret: creds.clientSecret,
            redirect_uri: redirectURI,
            grant_type: 'authorization_code',
            code_verifier: codeVerifier,
        }),
    });

    if (!tokenRes.ok) {
        throw new APIError('BAD_REQUEST', {
            message: 'Failed to exchange Google authorization code for tokens.',
        });
    }

    const tokens = (await tokenRes.json()) as GoogleTokenResponse;
    if (tokens.error) {
        throw new APIError('BAD_REQUEST', {
            message: `Google token exchange error: ${tokens.error}`,
        });
    }

    return tokens;
}

async function resolveGoogleProfile(tokens: GoogleTokenResponse, deps: TenantOAuthDeps): Promise<GoogleProfile> {
    if (tokens.id_token) {
        return decodeIdTokenPayload(tokens.id_token);
    }

    const userInfoRes = await deps.fetch(GOOGLE_USERINFO_URL, {
        headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    if (!userInfoRes.ok) {
        throw new APIError('BAD_REQUEST', {
            message: 'Failed to fetch Google user info.',
        });
    }

    return (await userInfoRes.json()) as GoogleProfile;
}

function normalizeFindUserByEmailResult(
    value: { user: OAuthUserResult['user'] } | OAuthUserResult['user'] | null
): OAuthUserResult['user'] | null {
    if (!value) return null;
    return 'user' in value ? value.user : value;
}

async function findOrCreateUserFromGoogleProfile(
    // biome-ignore lint/suspicious/noExplicitAny: internal Better Auth adapter type
    internalAdapter: any,
    profile: GoogleProfile,
    tokens: GoogleTokenResponse,
    deps: TenantOAuthDeps
): Promise<OAuthUserResult['user']> {
    const googleProviderId = 'google';
    const accountId = String(profile.sub);

    const existing = (await internalAdapter.findOAuthUser(
        profile.email,
        accountId,
        googleProviderId
    )) as OAuthUserResult | null;

    const accessTokenExpiresAt = toAccessTokenExpiry(tokens.expires_in, deps);

    if (existing?.user && existing?.linkedAccount) {
        await internalAdapter.updateAccount(existing.linkedAccount.id, {
            accessToken: tokens.access_token,
            ...(accessTokenExpiresAt && { accessTokenExpiresAt }),
        });
        return existing.user;
    }

    const existingEmailUser = normalizeFindUserByEmailResult(
        (await internalAdapter.findUserByEmail(profile.email)) as
            | { user: OAuthUserResult['user'] }
            | OAuthUserResult['user']
            | null
    );

    if (existingEmailUser) {
        await internalAdapter.linkAccount({
            userId: existingEmailUser.id,
            providerId: googleProviderId,
            accountId,
            accessToken: tokens.access_token,
            idToken: tokens.id_token,
            scope: tokens.scope,
            ...(accessTokenExpiresAt && { accessTokenExpiresAt }),
        });
        return existingEmailUser;
    }

    const created = (await internalAdapter.createOAuthUser(
        {
            email: profile.email,
            name: profile.name || profile.email,
            emailVerified: profile.email_verified ?? false,
            image: profile.picture ?? null,
        },
        {
            providerId: googleProviderId,
            accountId,
            accessToken: tokens.access_token,
            idToken: tokens.id_token,
            scope: tokens.scope,
            ...(accessTokenExpiresAt && { accessTokenExpiresAt }),
        }
    )) as { user: OAuthUserResult['user'] };

    return created.user;
}

async function ensureMemberAndActivateOrganization(
    // biome-ignore lint/suspicious/noExplicitAny: internal Better Auth adapter type
    adapter: any,
    // biome-ignore lint/suspicious/noExplicitAny: opaque Better Auth session shape
    session: any,
    userId: string,
    orgId: string | null
    // biome-ignore lint/suspicious/noExplicitAny: opaque Better Auth session shape
): Promise<any> {
    if (!orgId) {
        throw new APIError('BAD_REQUEST', {
            message: 'No organization ID found for the tenant.',
        });
    }

    const existingMember = (await adapter.findOne({
        model: 'member',
        where: [
            { field: 'organizationId', value: orgId },
            { field: 'userId', value: userId },
        ],
    })) as { id: string } | null;

    if (!existingMember) {
        await adapter.create({
            model: 'member',
            data: {
                id: randomUUID(),
                organizationId: orgId,
                userId,
                role: 'member',
                createdAt: new Date(),
            },
        });
    }

    const updatedSession = (await adapter.update({
        model: 'session',
        where: [{ field: 'token', value: session.token }],
        update: { activeOrganizationId: orgId },
    })) as typeof session | null;

    if (updatedSession) {
        return updatedSession;
    }

    // Patch in-memory if the adapter did not return the updated record.
    return { ...session, activeOrganizationId: orgId };
}

/**
 * A Better Auth plugin that adds per-tenant Google OAuth sign-in.
 *
 * Each tenant can register their own Google Cloud project so that users see
 * the tenant's app name on the Google consent screen. Credentials are stored
 * in the `tenant_oauth_config` table and fall back to platform credentials.
 */
export function tenantGoogleOAuth(options: TenantGoogleOAuthOptions): BetterAuthPlugin {
    const { pool, fallbackClientId, fallbackClientSecret } = options;

    const deps: TenantOAuthDeps = {
        now: () => Date.now(),
        fetch: (...args) => globalThis.fetch(...args),
        createState: () => randomBytes(32).toString('hex'),
        createCodeVerifier: generateCodeVerifier,
        ...(options.deps ?? {}),
    };

    return {
        id: 'tenant-google-oauth',

        /**
         * DB schema for storing per-org OAuth provider credentials.
         * Better Auth's migration CLI will create the `tenant_oauth_config` table.
         */
        schema: {
            tenantOAuthConfig: {
                modelName: 'tenant_oauth_config',
                fields: {
                    orgId: {
                        type: 'string',
                        required: true,
                        references: { model: 'organization', field: 'id' },
                        index: true,
                    },
                    provider: {
                        type: 'string',
                        required: true,
                    },
                    clientId: {
                        type: 'string',
                        required: true,
                    },
                    clientSecret: {
                        type: 'string',
                        required: true,
                        returned: false,
                    },
                    createdAt: {
                        type: 'date',
                        required: true,
                    },
                    updatedAt: {
                        type: 'date',
                        required: true,
                    },
                },
            },
        },

        endpoints: {
            /**
             * GET /api/auth/sign-in/google
             *
             * Resolves the tenant org from the request host, looks up the matching
             * Google credentials, and redirects the user to Google's authorization
             * endpoint with PKCE.
             */
            googleSignIn: createAuthEndpoint(
                '/sign-in/google',
                {
                    method: 'GET',
                    query: z.object({
                        callbackURL: z.string().optional(),
                    }),
                },
                async (ctx) => {
                    const { adapter, internalAdapter } = getAdapters(ctx.context);

                    // Resolve tenant org from request host — the host IS the slug.
                    const host = resolveRequestHost(ctx.request!);
                    const orgId = host ? await findOrganizationIdBySlug(pool, host) : null;

                    // Look up credentials.
                    const creds = await getCredentials(adapter, orgId, fallbackClientId, fallbackClientSecret);

                    // PKCE.
                    const codeVerifier = deps.createCodeVerifier();
                    const codeChallenge = generateCodeChallenge(codeVerifier);

                    // CSRF state — store in the verification table.
                    const state = deps.createState();
                    const payload: OAuthStatePayload = {
                        orgId,
                        callbackURL: ctx.query?.callbackURL ?? '/',
                        codeVerifier,
                    };
                    await saveOAuthState(internalAdapter, state, payload, deps);

                    const baseURL: string = (ctx.context as { baseURL: string }).baseURL;
                    const redirectURI = `${baseURL}/sign-in/google/callback`;

                    const params = new URLSearchParams({
                        client_id: creds.clientId,
                        redirect_uri: redirectURI,
                        response_type: 'code',
                        scope: GOOGLE_SCOPES,
                        state,
                        access_type: 'offline',
                        code_challenge: codeChallenge,
                        code_challenge_method: 'S256',
                    });

                    return ctx.redirect(`${GOOGLE_AUTH_URL}?${params.toString()}`);
                }
            ),

            /**
             * GET /api/auth/sign-in/google/callback
             *
             * Handles the redirect from Google. Exchanges the authorization code,
             * finds/creates the Better Auth user, creates a session, auto-binds
             * to the tenant org, and redirects to the original callbackURL.
             */
            googleCallback: createAuthEndpoint(
                '/sign-in/google/callback',
                {
                    method: 'GET',
                    query: z.object({
                        code: z.string().optional(),
                        state: z.string().optional(),
                        error: z.string().optional(),
                    }),
                },
                async (ctx) => {
                    const { code, state, error } = ctx.query ?? {};

                    if (error) {
                        throw new APIError('BAD_REQUEST', {
                            message: `Google OAuth error: ${error}`,
                        });
                    }
                    if (!code || !state) {
                        throw new APIError('BAD_REQUEST', {
                            message: 'Missing code or state parameter',
                        });
                    }

                    const { adapter, internalAdapter } = getAdapters(ctx.context);

                    // Validate and consume CSRF state.
                    const { orgId, callbackURL, codeVerifier } = await consumeOAuthState(internalAdapter, state, deps);

                    // Fetch credentials (orgId from state, already validated at authorize time).
                    const creds = await getCredentials(adapter, orgId, fallbackClientId, fallbackClientSecret);

                    const baseURL: string = (ctx.context as { baseURL: string }).baseURL;
                    const redirectURI = `${baseURL}/sign-in/google/callback`;

                    const tokens = await exchangeGoogleAuthorizationCode(deps, creds, code, codeVerifier, redirectURI);
                    const profile = await resolveGoogleProfile(tokens, deps);

                    if (!profile.email || !profile.sub) {
                        throw new APIError('BAD_REQUEST', {
                            message: 'Google account did not return an email address.',
                        });
                    }

                    const user = await findOrCreateUserFromGoogleProfile(internalAdapter, profile, tokens, deps);

                    // Create a Better Auth session.
                    // biome-ignore lint/suspicious/noExplicitAny: opaque Better Auth session shape
                    const session = (await internalAdapter.createSession(user.id)) as any;
                    if (!session) {
                        throw new APIError('INTERNAL_SERVER_ERROR', {
                            message: 'Failed to create session.',
                        });
                    }

                    const finalSession = await ensureMemberAndActivateOrganization(adapter, session, user.id, orgId);

                    // Set session cookie (includes cookie-cache JWT with activeOrganizationId).
                    // biome-ignore lint/suspicious/noExplicitAny: opaque Better Auth session/user shapes
                    await setSessionCookie(ctx, { session: finalSession, user: user as any });

                    return ctx.redirect(callbackURL || '/');
                }
            ),
        },
    };
}
