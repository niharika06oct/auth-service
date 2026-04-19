import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { createAuthEndpointMock, setSessionCookieMock, findOrganizationIdBySlugMock, resolveRequestHostMock } =
    vi.hoisted(() => ({
        createAuthEndpointMock: vi.fn((_path, _options, handler) => ({ handler })),
        setSessionCookieMock: vi.fn(async () => {}),
        findOrganizationIdBySlugMock: vi.fn(async (_pool: unknown, _slug: string): Promise<string | null> => null),
        resolveRequestHostMock: vi.fn((_request?: Request): string | null => null),
    }));

vi.mock('better-auth', () => ({
    APIError: class APIError extends Error {
        code: string;

        constructor(code: string, init?: { message?: string }) {
            super(init?.message ?? code);
            this.code = code;
        }
    },
}));

vi.mock('better-auth/api', () => ({
    createAuthEndpoint: createAuthEndpointMock,
}));

vi.mock('better-auth/cookies', () => ({
    setSessionCookie: setSessionCookieMock,
}));

vi.mock('../../lib/auto-bind.js', () => ({
    findOrganizationIdBySlug: findOrganizationIdBySlugMock,
}));

vi.mock('../../lib/host.js', () => ({
    resolveRequestHost: resolveRequestHostMock,
}));

import { tenantGoogleOAuth } from '../../lib/tenant-google-oauth.js';

function makeIdToken(payload: Record<string, unknown>): string {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    return `header.${encoded}.signature`;
}

function getHandlers(options?: Partial<Parameters<typeof tenantGoogleOAuth>[0]>) {
    const plugin = tenantGoogleOAuth({
        pool: {} as never,
        fallbackClientId: 'fallback-client-id',
        fallbackClientSecret: 'fallback-client-secret',
        ...options,
    });

    const endpoints = plugin.endpoints as unknown as {
        googleSignIn: { handler: (ctx: Record<string, unknown>) => Promise<unknown> };
        googleCallback: { handler: (ctx: Record<string, unknown>) => Promise<unknown> };
    };

    return {
        signIn: endpoints.googleSignIn.handler,
        callback: endpoints.googleCallback.handler,
    };
}

function createCtx(overrides?: {
    query?: Record<string, string | undefined>;
    request?: Request;
    context?: Record<string, unknown>;
    redirect?: ReturnType<typeof vi.fn>;
}) {
    const adapter = {
        findOne: vi.fn(async (..._args: any[]): Promise<any> => null),
        create: vi.fn(async (..._args: any[]): Promise<any> => ({})),
        update: vi.fn(
            async (..._args: any[]): Promise<any> => ({
                token: 'session-token',
                activeOrganizationId: 'org_123',
            })
        ),
    };

    const internalAdapter = {
        createVerificationValue: vi.fn(async (..._args: any[]): Promise<any> => ({})),
        findVerificationValue: vi.fn(
            async (..._args: any[]): Promise<any> => ({
                value: JSON.stringify({
                    orgId: 'org_123',
                    callbackURL: '/after',
                    codeVerifier: 'verifier-123',
                }),
                expiresAt: new Date(Date.now() + 60_000),
            })
        ),
        deleteVerificationByIdentifier: vi.fn(async (..._args: any[]): Promise<any> => {}),
        findOAuthUser: vi.fn(async (..._args: any[]): Promise<any> => null),
        updateAccount: vi.fn(async (..._args: any[]): Promise<any> => {}),
        findUserByEmail: vi.fn(async (..._args: any[]): Promise<any> => null),
        linkAccount: vi.fn(async (..._args: any[]): Promise<any> => {}),
        createOAuthUser: vi.fn(
            async (user: { email: string; name: string; image: string | null }): Promise<any> => ({
                user: { id: 'user_123', email: user.email, name: user.name, image: user.image },
            })
        ),
        createSession: vi.fn(async (..._args: any[]): Promise<any> => ({ token: 'session-token' })),
    };

    const redirect =
        overrides?.redirect ??
        vi.fn((url: string) => ({
            status: 302,
            url,
        }));

    return {
        ctx: {
            request: overrides?.request ?? new Request('http://localhost/api/auth'),
            query: overrides?.query ?? {},
            context: {
                adapter,
                internalAdapter,
                baseURL: 'http://localhost/api/auth',
                ...overrides?.context,
            },
            redirect,
        },
        adapter,
        internalAdapter,
        redirect,
    };
}

describe('tenantGoogleOAuth', () => {
    beforeEach(() => {
        vi.clearAllMocks();
        resolveRequestHostMock.mockReturnValue(null);
        findOrganizationIdBySlugMock.mockResolvedValue(null);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('throws when no tenant or fallback credentials are configured on sign-in', async () => {
        const { signIn } = getHandlers({
            fallbackClientId: undefined,
            fallbackClientSecret: undefined,
        });
        const { ctx } = createCtx();

        await expect(signIn(ctx)).rejects.toThrow(
            'Google sign-in is not configured for this tenant. Register your Google OAuth credentials via the admin API.'
        );
    });

    it('surfaces an OAuth error returned by Google', async () => {
        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { error: 'access_denied' },
        });

        await expect(callback(ctx)).rejects.toThrow('Google OAuth error: access_denied');
    });

    it('uses tenant-specific credentials and stores OAuth state during sign-in', async () => {
        resolveRequestHostMock.mockReturnValue('tenant.example.com');
        findOrganizationIdBySlugMock.mockResolvedValue('org_123');

        const { signIn } = getHandlers();
        const { ctx, adapter, internalAdapter, redirect } = createCtx();
        adapter.findOne.mockResolvedValue({
            clientId: 'tenant-client-id',
            clientSecret: 'tenant-client-secret',
        });

        const result = await signIn(ctx);

        expect(findOrganizationIdBySlugMock).toHaveBeenCalledWith(expect.anything(), 'tenant.example.com');
        expect(internalAdapter.createVerificationValue).toHaveBeenCalledWith(
            expect.objectContaining({
                identifier: expect.stringContaining('google-oauth-state:'),
                value: expect.stringContaining('"orgId":"org_123"'),
            })
        );
        expect(redirect).toHaveBeenCalledWith(expect.stringContaining('client_id=tenant-client-id'));
        expect(redirect).toHaveBeenCalledWith(expect.stringContaining('code_challenge='));
        expect(result).toEqual(expect.objectContaining({ status: 302 }));
    });

    it('rejects a callback without both code and state', async () => {
        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code' },
        });

        await expect(callback(ctx)).rejects.toThrow('Missing code or state parameter');
    });

    it('rejects the callback when the token exchange request fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async () => new Response('upstream error', { status: 502 }))
        );

        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });

        await expect(callback(ctx)).rejects.toThrow('Failed to exchange Google authorization code for tokens.');
    });

    it('rejects the callback when Google returns a token exchange error payload', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(JSON.stringify({ error: 'invalid_grant' }), {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' },
                    })
            )
        );

        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });

        await expect(callback(ctx)).rejects.toThrow('Google token exchange error: invalid_grant');
    });

    it('rejects the callback when the ID token is malformed', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            id_token: 'not-a-jwt',
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    )
            )
        );

        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });

        await expect(callback(ctx)).rejects.toThrow('Invalid ID token format');
    });

    it('rejects the callback when the userinfo endpoint fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (input: RequestInfo | URL) => {
                const url = input instanceof Request ? input.url : String(input);

                if (url === 'https://oauth2.googleapis.com/token') {
                    return new Response(JSON.stringify({ access_token: 'access-token' }), {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' },
                    });
                }

                return new Response('userinfo error', { status: 500 });
            })
        );

        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });

        await expect(callback(ctx)).rejects.toThrow('Failed to fetch Google user info.');
    });

    it('rejects the callback when the Google profile lacks an email address', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (input: RequestInfo | URL) => {
                const url = input instanceof Request ? input.url : String(input);

                if (url === 'https://oauth2.googleapis.com/token') {
                    return new Response(JSON.stringify({ access_token: 'access-token' }), {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' },
                    });
                }

                return new Response(JSON.stringify({ sub: 'google-sub-123' }), {
                    status: 200,
                    headers: { 'Content-Type': 'application/json' },
                });
            })
        );

        const { callback } = getHandlers();
        const { ctx } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });

        await expect(callback(ctx)).rejects.toThrow('Google account did not return an email address.');
    });

    it('falls back to the userinfo endpoint and patches the session when update returns null', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(async (input: RequestInfo | URL) => {
                const url = input instanceof Request ? input.url : String(input);

                if (url === 'https://oauth2.googleapis.com/token') {
                    return new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            expires_in: 3600,
                            scope: 'openid email profile',
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    );
                }

                return new Response(
                    JSON.stringify({
                        sub: 'google-sub-123',
                        email: 'user@example.com',
                        name: 'Google User',
                    }),
                    {
                        status: 200,
                        headers: { 'Content-Type': 'application/json' },
                    }
                );
            })
        );

        const { callback } = getHandlers();
        const { ctx, adapter, internalAdapter, redirect } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });
        adapter.update.mockResolvedValue(null);

        const result = await callback(ctx);

        expect(result).toEqual({ status: 302, url: '/after' });
        expect(internalAdapter.createOAuthUser).toHaveBeenCalled();
        expect(setSessionCookieMock).toHaveBeenCalledWith(
            ctx,
            expect.objectContaining({
                session: expect.objectContaining({
                    token: 'session-token',
                    activeOrganizationId: 'org_123',
                }),
            })
        );
        expect(redirect).toHaveBeenCalledWith('/after');
    });

    it('updates the linked account for a returning Google user', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            expires_in: 3600,
                            id_token: makeIdToken({
                                sub: 'google-sub-123',
                                email: 'user@example.com',
                            }),
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    )
            )
        );

        const { callback } = getHandlers();
        const { ctx, adapter, internalAdapter } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });
        internalAdapter.findOAuthUser.mockResolvedValue({
            user: { id: 'user_123', email: 'user@example.com', name: 'Google User' },
            linkedAccount: { id: 'account_123' },
        });
        adapter.update.mockResolvedValue({
            token: 'session-token',
            activeOrganizationId: 'org_123',
            patched: true,
        });

        await callback(ctx);

        expect(internalAdapter.updateAccount).toHaveBeenCalledWith(
            'account_123',
            expect.objectContaining({
                accessToken: 'access-token',
                accessTokenExpiresAt: expect.any(Date),
            })
        );
        expect(setSessionCookieMock).toHaveBeenCalledWith(
            ctx,
            expect.objectContaining({
                session: expect.objectContaining({
                    activeOrganizationId: 'org_123',
                    patched: true,
                }),
            })
        );
    });

    it('links Google to an existing email user when no linked account exists', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            expires_in: 3600,
                            scope: 'openid email profile',
                            id_token: makeIdToken({
                                sub: 'google-sub-123',
                                email: 'user@example.com',
                            }),
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    )
            )
        );

        const { callback } = getHandlers();
        const { ctx, internalAdapter } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });
        internalAdapter.findUserByEmail.mockResolvedValue({
            user: { id: 'user_123', email: 'user@example.com', name: 'Existing User' },
        });

        await callback(ctx);

        expect(internalAdapter.linkAccount).toHaveBeenCalledWith(
            expect.objectContaining({
                userId: 'user_123',
                providerId: 'google',
                accountId: 'google-sub-123',
                accessToken: 'access-token',
                accessTokenExpiresAt: expect.any(Date),
            })
        );
        expect(internalAdapter.createOAuthUser).not.toHaveBeenCalled();
    });

    it('rejects the callback when session creation fails', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            id_token: makeIdToken({
                                sub: 'google-sub-123',
                                email: 'user@example.com',
                            }),
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    )
            )
        );

        const { callback } = getHandlers();
        const { ctx, internalAdapter } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });
        internalAdapter.createSession.mockResolvedValue(null);

        await expect(callback(ctx)).rejects.toThrow('Failed to create session.');
    });

    it('rejects the callback when no organization id is present in the stored state', async () => {
        vi.stubGlobal(
            'fetch',
            vi.fn(
                async () =>
                    new Response(
                        JSON.stringify({
                            access_token: 'access-token',
                            id_token: makeIdToken({
                                sub: 'google-sub-123',
                                email: 'user@example.com',
                            }),
                        }),
                        {
                            status: 200,
                            headers: { 'Content-Type': 'application/json' },
                        }
                    )
            )
        );

        const { callback } = getHandlers();
        const { ctx, internalAdapter } = createCtx({
            query: { code: 'auth-code', state: 'state-123' },
        });
        internalAdapter.findVerificationValue.mockResolvedValue({
            value: JSON.stringify({
                orgId: null,
                callbackURL: '/after',
                codeVerifier: 'verifier-123',
            }),
            expiresAt: new Date(Date.now() + 60_000),
        });

        await expect(callback(ctx)).rejects.toThrow('No organization ID found for the tenant.');
    });
});
