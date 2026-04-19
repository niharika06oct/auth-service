import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { sentOtps } from '../../lib/sms.js';
import { createOrg, createUserWithToken, signInViaOtp, verifyInternalToken } from '../helpers/auth-helpers.js';

const AUTO_BIND_HOST = 'autobind.example.com';
const COMPANY_1_HOST = 'company1-auto-bind.com';
const COMPANY_1_SLUG = COMPANY_1_HOST;
const COMPANY_2_HOST = 'company2-auto-bind.com';
const COMPANY_2_SLUG = COMPANY_2_HOST;

describe('Phone OTP auto-bind', () => {
    it('auto-binds users to the whitelisted host organization and sets it active', async () => {
        const owner = await createUserWithToken(`auto-bind-owner-${Date.now()}@example.com`);
        const organization = await createOrg(AUTO_BIND_HOST, AUTO_BIND_HOST, owner.userId);

        const token = await signInViaOtp('+919300000001', AUTO_BIND_HOST, '10.0.6.3');

        const result = await verifyInternalToken(token);
        expect(result.valid).toBe(true);
        expect(result.orgId).toBe(organization.id);
        expect(result.role).toBe('member');
    });

    it('returns 403 when the request host has no registered org', async () => {
        const phone = '+919300000002';
        const unregisteredHost = 'not-allowed.example.com';

        // Send OTP without X-Forwarded-Host so the guard doesn't block delivery.
        // The OTP is device-level; the tenant check only matters on verify.
        await app.request('/api/auth/phone-number/send-otp', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-forwarded-for': '10.0.6.4',
            },
            body: JSON.stringify({ phoneNumber: phone }),
        });

        const otp = sentOtps.findLast((e) => e.phoneNumber === phone)?.code;
        expect(otp).toBeDefined();

        const verifyRes = await app.request('/api/auth/phone-number/verify', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-forwarded-host': unregisteredHost,
                'x-forwarded-for': '10.0.6.4',
            },
            body: JSON.stringify({ phoneNumber: phone, code: otp }),
        });

        expect(verifyRes.status).toBe(403);
        const body = (await verifyRes.json()) as { error: string };
        expect(body.error).toMatch(/tenant not registered/i);
    });

    it('keeps org context isolated per session when the same user signs in to company1 and company2', async () => {
        const owner = await createUserWithToken(`multi-org-owner-${Date.now()}@example.com`);
        const phone = '+919300000003';

        const company1Org = await createOrg(COMPANY_1_HOST, COMPANY_1_SLUG, owner.userId);
        const company2Org = await createOrg(COMPANY_2_HOST, COMPANY_2_SLUG, owner.userId);

        // Company1 sign-in → company1 org context
        const company1Token = await signInViaOtp(phone, COMPANY_1_HOST, '10.0.6.5');
        const company1Result = await verifyInternalToken(company1Token);
        expect(company1Result.valid).toBe(true);
        expect(company1Result.orgId).toBe(company1Org.id);
        expect(company1Result.role).toBe('member');

        // Same user signs in on company2 → company2 org context
        const company2Token = await signInViaOtp(phone, COMPANY_2_HOST, '10.0.6.6');
        const company2Result = await verifyInternalToken(company2Token);
        expect(company2Result.valid).toBe(true);
        expect(company2Result.orgId).toBe(company2Org.id);
        expect(company2Result.role).toBe('member');

        // Original company1 token still maps to company1
        const company1Again = await verifyInternalToken(company1Token);
        expect(company1Again.valid).toBe(true);
        expect(company1Again.orgId).toBe(company1Org.id);
        expect(company1Again.role).toBe('member');
    });
});
