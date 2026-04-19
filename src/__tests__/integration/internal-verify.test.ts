import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { SERVICE_KEY, buildInternalHeaders, internalJsonRequest, signInViaOtp } from '../helpers/auth-helpers.js';

function postVerify(body: unknown, serviceKey = SERVICE_KEY) {
    return internalJsonRequest('/internal/verify', body, serviceKey);
}

describe('POST /internal/verify', () => {
    describe('authentication', () => {
        it('returns 401 when the service API key is missing', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: { 'content-type': 'application/json' },
                body: JSON.stringify({ token: 'anything' }),
            });
            expect(res.status).toBe(401);
        });

        it('returns 401 when the service API key is wrong', async () => {
            const res = await postVerify({ token: 'anything' }, 'wrong-key-that-is-32-characters-long');
            expect(res.status).toBe(401);
        });
    });

    describe('valid session token', () => {
        it('returns { valid: true } with userId for a live session', async () => {
            const token = await signInViaOtp('+919200000001', undefined, '10.0.2.1');

            const res = await postVerify({ token });

            expect(res.status).toBe(200);
            const body = (await res.json()) as {
                valid: boolean;
                userId: string;
                orgId: null;
                role: null;
            };
            expect(body.valid).toBe(true);
            expect(typeof body.userId).toBe('string');
            expect(body.orgId).toBeNull();
            expect(body.role).toBeNull();
        });
    });

    describe('invalid or expired tokens', () => {
        it('returns { valid: false } for a random string token', async () => {
            const res = await postVerify({ token: 'not-a-real-session-token' });

            expect(res.status).toBe(200);
            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });

        it('returns { valid: false } after the session is signed out', async () => {
            const token = await signInViaOtp('+919200000002', undefined, '10.0.2.2');

            await app.request('/api/auth/sign-out', {
                method: 'POST',
                headers: { authorization: `Bearer ${token}` },
            });

            const res = await postVerify({ token });

            const body = (await res.json()) as { valid: boolean };
            expect(body.valid).toBe(false);
        });
    });

    describe('request body validation', () => {
        it.each([
            { name: 'missing token field', body: {} },
            { name: 'empty token string', body: { token: '' } },
        ])('returns 400 for $name', async ({ body }) => {
            const res = await postVerify(body);
            expect(res.status).toBe(400);
        });

        it('returns 400 for malformed JSON', async () => {
            const res = await app.request('/internal/verify', {
                method: 'POST',
                headers: buildInternalHeaders(),
                body: 'not json',
            });
            expect(res.status).toBe(400);
        });
    });
});
