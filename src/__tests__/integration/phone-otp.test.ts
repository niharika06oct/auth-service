import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { sentOtps } from '../../lib/sms.js';

const TEST_PHONE = '+919876543210';
const INVALID_PHONE = '+12025551234'; // US number — rejected by validator

describe('Phone OTP: send-otp', () => {
    it('sends an OTP to a valid Indian mobile number', async () => {
        const res = await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: TEST_PHONE }),
        });
        expect(res.status).toBe(200);
    });

    it('rejects an invalid phone number with 400', async () => {
        const res = await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: INVALID_PHONE }),
        });
        expect(res.status).toBe(400);
    });
});

describe('Phone OTP: verify and sign-up', () => {
    it('creates a session after a valid OTP is submitted', async () => {
        const phone = '+919000000001';

        await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.3.1' },
            body: JSON.stringify({ phoneNumber: phone }),
        });

        // sentOtps is populated by the SMS mock in src/lib/sms.ts
        const otp = sentOtps.findLast((e) => e.phoneNumber === phone)?.code;
        expect(otp).toBeDefined();

        const verifyRes = await app.request('/api/auth/phone-number/verify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: otp }),
        });

        expect(verifyRes.status).toBe(200);
        const body = (await verifyRes.json()) as { token?: string; user?: { id: string } };
        expect(body.user?.id).toBeDefined();
    });

    it('rejects an incorrect OTP code', async () => {
        const phone = '+919000000002';

        await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.3.2' },
            body: JSON.stringify({ phoneNumber: phone }),
        });

        const verifyRes = await app.request('/api/auth/phone-number/verify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: '000000' }),
        });

        expect(verifyRes.status).not.toBe(200);
    });

    it('rejects OTP reuse after successful verification', async () => {
        const phone = '+919000000003';

        await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: { 'content-type': 'application/json', 'x-forwarded-for': '10.0.3.3' },
            body: JSON.stringify({ phoneNumber: phone }),
        });

        const otp = sentOtps.findLast((e) => e.phoneNumber === phone)?.code;

        // First verify — should succeed
        const first = await app.request('/api/auth/phone-number/verify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: otp }),
        });
        expect(first.status).toBe(200);

        // Second verify with same code — should fail
        const second = await app.request('/api/auth/phone-number/verify', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ phoneNumber: phone, code: otp }),
        });
        expect(second.status).not.toBe(200);
    });
});

describe('Phone OTP: rate limiting', () => {
    it('returns 429 on the 4th send-otp request within 15 minutes for the same number', async () => {
        const phone = '+919000000099';

        // x-forwarded-for is required — Better Auth's rate limiter skips enforcement
        // when the client IP cannot be determined (e.g. in-process app.request calls).
        const headers = {
            'content-type': 'application/json',
            'x-forwarded-for': '10.0.0.99',
        };

        for (let i = 0; i < 3; i++) {
            const res = await app.request('/api/auth/phone-number/send-otp', {
                method: 'POST',
                headers,
                body: JSON.stringify({ phoneNumber: phone }),
            });
            expect(res.status).toBe(200);
        }

        const fourth = await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers,
            body: JSON.stringify({ phoneNumber: phone }),
        });
        expect(fourth.status).toBe(429);
    });
});
