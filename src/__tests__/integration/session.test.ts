import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { signInViaOtp } from '../helpers/auth-helpers.js';

describe('Session lifecycle', () => {
    it('GET /api/auth/get-session returns the active session after sign-in', async () => {
        const token = await signInViaOtp('+919100000001', undefined, '10.0.1.1');

        const res = await app.request('/api/auth/get-session', {
            headers: { authorization: `Bearer ${token}` },
        });

        expect(res.status).toBe(200);
        const body = (await res.json()) as { user: { id: string }; session: { id: string } };
        expect(body.user).toBeDefined();
        expect(body.session).toBeDefined();
    });

    it('GET /api/auth/get-session returns null session with an invalid token', async () => {
        const res = await app.request('/api/auth/get-session', {
            headers: { authorization: 'Bearer invalid-token-xyz' },
        });
        expect(res.status).toBe(200);
        const body = await res.json();
        expect(body).toBeNull();
    });

    it('sign-out invalidates the session', async () => {
        const token = await signInViaOtp('+919100000002', undefined, '10.0.1.2');

        const signOutRes = await app.request('/api/auth/sign-out', {
            method: 'POST',
            headers: { authorization: `Bearer ${token}` },
        });
        expect(signOutRes.status).toBe(200);

        const sessionRes = await app.request('/api/auth/get-session', {
            headers: { authorization: `Bearer ${token}` },
        });
        expect(sessionRes.status).toBe(200);
        const body = await sessionRes.json();
        expect(body).toBeNull();
    });
});
