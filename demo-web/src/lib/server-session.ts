import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestHost, getRequestProtocol } from '@tanstack/react-start/server';

export type SessionResponse = {
    user: Record<string, any> | null;
    session: Record<string, any> | null;
} | null;

export const getSessionServerFn = createServerFn().handler(async () => {
    const cookie = getRequestHeader('cookie') ?? '';
    if (!cookie) return null as SessionResponse;

    const host = getRequestHeader('x-forwarded-host') ?? getRequestHost();
    const proto = getRequestHeader('x-forwarded-proto') ?? getRequestProtocol();
    const origin = getRequestHeader('origin') ?? `${proto}://${host}`;

    const res = await fetch(`${proto}://${host}/api/auth/get-session`, {
        method: 'GET',
        headers: {
            cookie,
            origin,
            host,
            'x-forwarded-host': host,
            'x-forwarded-proto': proto,
            accept: 'application/json',
        },
        cache: 'no-store',
    });

    if (!res.ok) return null as SessionResponse;

    const data = (await res.json()) as SessionResponse;
    return data?.session ? data : null;
});

const SESSION_CACHE_TTL_MS = 60_000;
let cachedSession: { value: SessionResponse; at: number } | null = null;

// Client-side TTL cache around getSessionServerFn. SSR calls pass through.
// TanStack Router's defaultStaleTime only governs `loader`, not `beforeLoad`,
// so caching the function itself is the smallest fix for repeat-nav cost.
// Call invalidateSessionCache() after any auth state change.
export async function getSessionCached(): Promise<SessionResponse> {
    if (typeof window === 'undefined') return getSessionServerFn();
    if (cachedSession && Date.now() - cachedSession.at < SESSION_CACHE_TTL_MS) {
        return cachedSession.value;
    }
    const value = await getSessionServerFn();
    cachedSession = { value, at: Date.now() };
    return value;
}

export function invalidateSessionCache(): void {
    cachedSession = null;
}
