import { Hono } from 'hono';
import { auth } from './auth.js';
import { pool } from './db.js';
import { autoBindAfterAuth, requireRegisteredHost } from './lib/auto-bind.js';
import { createInternalRouter } from './routes/internal.js';

export const app = new Hono();

// Better Auth handles all auth routes. It reads X-Forwarded-Host to resolve the
// per-tenant base URL so cookies and JWT claims are scoped to the correct origin.
app.on(['GET', 'POST', 'PUT', 'DELETE', 'PATCH'], '/api/auth/**', async (c) => {
    const guard = await requireRegisteredHost(pool, c.req.raw);
    if (guard) return guard;

    const authResponse = await auth.handler(c.req.raw);
    return autoBindAfterAuth(auth.api, pool, c.req.raw, authResponse);
});

// Kubernetes liveness probe — always 200 if the process is alive
app.get('/health', (c) => c.json({ status: 'ok' }));

// Kubernetes readiness probe — 503 until the DB is reachable
app.get('/ready', async (c) => {
    try {
        await pool.query('SELECT 1');
        return c.json({ status: 'ok' });
    } catch (err) {
        /* v8 ignore start */
        console.error('Readiness check failed:', err);
        return c.json({ status: 'error', message: 'Database unavailable' }, 503);
        /* v8 ignore stop */
    }
});

// /internal/* routes are cluster-internal only (enforced by K8s NetworkPolicy)
app.route('/internal', createInternalRouter(auth, pool));
