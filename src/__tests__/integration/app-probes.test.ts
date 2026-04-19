import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';

describe('Kubernetes probes', () => {
    describe('GET /health', () => {
        it('returns 200 with { status: ok }', async () => {
            const res = await app.request('/health');
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body).toEqual({ status: 'ok' });
        });
    });

    describe('GET /ready', () => {
        it('returns 200 when the database is reachable', async () => {
            const res = await app.request('/ready');
            expect(res.status).toBe(200);
            const body = await res.json();
            expect(body).toEqual({ status: 'ok' });
        });
    });
});
