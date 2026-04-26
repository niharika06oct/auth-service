import { createServerFn } from '@tanstack/react-start';
import { getRequestHeader, getRequestHost, getRequestProtocol } from '@tanstack/react-start/server';

type SessionResponse = {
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
