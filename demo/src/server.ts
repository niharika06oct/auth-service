import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';

const startFetch = createStartHandler(defaultStreamHandler);

const ANALYTICS_PROXY_PREFIX = '/_a/';

/**
 * GA4 collect endpoint (`/_a/g/...`) → www.google-analytics.com.
 * gtag.js script (`/_a/gtag/js?id=...`) → www.googletagmanager.com.
 *
 * Same-origin proxy keeps GA4 traffic first-party so adblock filters that
 * target google-analytics.com / googletagmanager.com can't drop it. Mirrors
 * the dev-time rules in vite.config.ts so dev and prod URLs are identical.
 *
 * Hardening:
 *  - Strip `cookie` and `host` so first-party auth cookies never reach Google.
 *  - Append the inbound IP to `x-forwarded-for` (preserve any existing chain
 *    populated by the upstream reverse proxy).
 *  - Forward only specific request headers; drop everything else.
 */
const ANALYTICS_FORWARD_HEADERS = new Set([
    'user-agent',
    'accept',
    'accept-language',
    'accept-encoding',
    'content-type',
    'content-length',
    'referer',
    'origin',
]);

function buildUpstream(pathname: string, search: string): URL | null {
    if (pathname.startsWith('/_a/g/')) {
        const u = new URL('https://www.google-analytics.com');
        u.pathname = pathname.slice('/_a/g'.length); // strip "/_a/g", keep leading "/"
        u.search = search;
        return u;
    }
    if (pathname.startsWith('/_a/gtag/') || pathname === '/_a/gtm.js') {
        const u = new URL('https://www.googletagmanager.com');
        u.pathname = pathname.slice('/_a'.length);
        u.search = search;
        return u;
    }
    return null;
}

function pickClientIp(req: Request): string | null {
    const xff = req.headers.get('x-forwarded-for');
    if (xff) return xff;
    // Common platform headers (Cloudflare, Fly, etc.). Fall back to null —
    // Google's collector tolerates a missing client IP and infers from the
    // outbound TCP socket if our hosting platform passes through.
    return req.headers.get('cf-connecting-ip') ?? req.headers.get('x-real-ip');
}

async function proxyToGoogle(request: Request, upstream: URL): Promise<Response> {
    const headers = new Headers();
    for (const [key, value] of request.headers) {
        if (ANALYTICS_FORWARD_HEADERS.has(key.toLowerCase())) headers.set(key, value);
    }
    const clientIp = pickClientIp(request);
    if (clientIp) headers.set('x-forwarded-for', clientIp);

    const init: RequestInit = {
        method: request.method,
        headers,
        redirect: 'manual',
    };
    if (request.method !== 'GET' && request.method !== 'HEAD') {
        init.body = await request.arrayBuffer();
    }

    const upstreamRes = await fetch(upstream.toString(), init);
    // Strip Set-Cookie defensively — never let Google set first-party cookies
    // on our origin via the proxy.
    const respHeaders = new Headers(upstreamRes.headers);
    respHeaders.delete('set-cookie');
    return new Response(upstreamRes.body, {
        status: upstreamRes.status,
        statusText: upstreamRes.statusText,
        headers: respHeaders,
    });
}

/**
 * Kubernetes probe endpoints.
 *  - /healthz: liveness — process is up. Cheapest possible response so a
 *    flapping liveness probe never gets queued behind real work.
 *  - /readyz: readiness — should we route traffic here. We don't gate on the
 *    auth-service being reachable: every replica would unready simultaneously
 *    and take the whole service down, plus we still want to serve the SPA so
 *    users see a useful error page rather than a 503 from the ingress.
 */
function probeResponse(): Response {
    return new Response('ok\n', {
        status: 200,
        headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
}

export default {
    async fetch(request: Request): Promise<Response> {
        const url = new URL(request.url);
        if (url.pathname === '/healthz' || url.pathname === '/readyz') {
            return probeResponse();
        }
        if (url.pathname.startsWith(ANALYTICS_PROXY_PREFIX)) {
            const upstream = buildUpstream(url.pathname, url.search);
            if (upstream) return proxyToGoogle(request, upstream);
            return new Response('Not Found', { status: 404 });
        }
        return startFetch(request);
    },
};
