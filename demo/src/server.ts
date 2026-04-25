import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';

const startFetch = createStartHandler(defaultStreamHandler);

const ANALYTICS_PROXY_PREFIX = '/_p/';

/**
 * Same-origin telemetry proxy. Path scheme is deliberately neutral — uBlock
 * Origin's default lists pattern-match `/gtag/js?id=` and `/g/collect`
 * regardless of host, so the previous `/_a/gtag/js?id=…` URL was still
 * blocked despite being first-party.
 *
 *   /_p/s.js?id=…    → googletagmanager.com/gtag/js?id=…   (gtag bootstrap)
 *   /_p/m/g/collect…  → google-analytics.com/g/collect…    (GA4 beacons)
 *   /_p/fl/…          → firebaselogging.googleapis.com/…   (Performance v0cc/log)
 *   /_p/flp/…         → firebaselogging-pa.googleapis.com/…(Performance firelog)
 *
 * Mirrored by the dev-time rules in vite.config.ts so dev and prod URLs are
 * identical. Hardening:
 *  - Strip `cookie` and `host` so first-party auth cookies never reach Google.
 *  - Append the inbound IP to `x-forwarded-for` (preserve any existing chain).
 *  - Forward only specific request headers; drop everything else.
 *  - Log every proxy hop as structured JSON for debugging missing events.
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
    if (pathname === '/_p/s.js') {
        const u = new URL('https://www.googletagmanager.com/gtag/js');
        u.search = search;
        return u;
    }
    if (pathname.startsWith('/_p/m/')) {
        const u = new URL('https://www.google-analytics.com');
        u.pathname = pathname.slice('/_p/m'.length); // strip "/_p/m", keep leading "/"
        u.search = search;
        return u;
    }
    if (pathname.startsWith('/_p/flp/')) {
        const u = new URL('https://firebaselogging-pa.googleapis.com');
        u.pathname = pathname.slice('/_p/flp'.length);
        u.search = search;
        return u;
    }
    if (pathname.startsWith('/_p/fl/')) {
        const u = new URL('https://firebaselogging.googleapis.com');
        u.pathname = pathname.slice('/_p/fl'.length);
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

    const startedAt = Date.now();
    const inboundPath = new URL(request.url).pathname;
    let upstreamRes: Response;
    try {
        upstreamRes = await fetch(upstream.toString(), init);
    } catch (err) {
        // Network-level failures (DNS, TLS, upstream down). Without this log,
        // a missing event would be invisible — the SDK fires-and-forgets.
        console.log(
            JSON.stringify({
                msg: 'proxy_fetch_error',
                method: request.method,
                inbound: inboundPath,
                upstream: upstream.toString(),
                ms: Date.now() - startedAt,
                err: err instanceof Error ? err.message : String(err),
            }),
        );
        return new Response('Bad Gateway', { status: 502 });
    }

    const ms = Date.now() - startedAt;
    if (!upstreamRes.ok) {
        console.log(
            JSON.stringify({
                msg: 'proxy_upstream_non_2xx',
                method: request.method,
                inbound: inboundPath,
                upstream: upstream.toString(),
                status: upstreamRes.status,
                ms,
            }),
        );
    } else {
        console.log(
            JSON.stringify({
                msg: 'proxy_ok',
                method: request.method,
                inbound: inboundPath,
                upstream_host: upstream.host,
                status: upstreamRes.status,
                ms,
            }),
        );
    }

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
            console.log(
                JSON.stringify({
                    msg: 'proxy_route_unmatched',
                    method: request.method,
                    inbound: url.pathname,
                }),
            );
            return new Response('Not Found', { status: 404 });
        }
        return startFetch(request);
    },
};
