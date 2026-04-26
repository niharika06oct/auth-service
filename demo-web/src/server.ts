import { createStartHandler, defaultStreamHandler } from '@tanstack/react-start/server';

const startFetch = createStartHandler(defaultStreamHandler);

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
        return startFetch(request);
    },
};
