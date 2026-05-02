/**
 * Integration tests for email/password auto-bind.
 *
 * Auto-bind fires after `POST /sign-up/email` and `POST /sign-in/email` when
 * the request carries an `X-Forwarded-Host` that matches an org's slug in the
 * database.  The new session is automatically added as a member of that org
 * and it is set as the session's active organisation.
 *
 * Orgs are created with slug = host so the DB lookup resolves them by host.
 */

import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { env } from '../../lib/env.js';
import {
    createOrg,
    createUserWithToken,
    signInViaEmail,
    signUpViaEmail,
    verifyInternalToken,
} from '../helpers/auth-helpers.js';

const TEST_REQUEST_ORIGIN = new URL(env.BETTER_AUTH_URL).origin;

let counter = 1;

const getHostAndSlugForCompany = () => {
    counter++;
    const host = `company${counter}-email-auto-bind.com`;
    return { host, slug: host };
};

describe('Email sign-up auto-bind', () => {
    it('binds a new user to the org matching the request host after sign-up', async () => {
        const owner = await createUserWithToken(`email-bind-owner-${Date.now()}@example.com`);
        const { host: company1Host, slug: company1Slug } = getHostAndSlugForCompany();
        const org = await createOrg(company1Host, company1Slug, owner.userId);

        const { token, userId } = await signUpViaEmail(
            `new-user-${Date.now()}@example.com`,
            'SecureTestPass123!',
            company1Host,
            '10.0.7.1'
        );

        const result = await verifyInternalToken(token);
        expect(result.valid).toBe(true);
        expect(result.orgId).toBe(org.id);
        expect(result.role).toBe('member');
        expect(result.userId).toBe(userId);
    });

    it('returns 403 when the sign-up host has no registered org', async () => {
        const res = await app.request('/api/auth/sign-up/email', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                'x-forwarded-for': '10.0.7.2',
                'x-forwarded-host': 'unknown.example.com',
                origin: TEST_REQUEST_ORIGIN,
            },
            body: JSON.stringify({
                email: `unbound-${Date.now()}@example.com`,
                password: 'SecureTestPass123!',
                name: 'New User',
            }),
        });

        expect(res.status).toBe(403);
        const body = (await res.json()) as { error: string };
        expect(body.error).toMatch(/tenant not registered/i);
    });

    it('does not auto-bind when no host header is sent', async () => {
        const { token } = await signUpViaEmail(
            `no-host-${Date.now()}@example.com`,
            'SecureTestPass123!',
            undefined, // no X-Forwarded-Host
            '10.0.7.3'
        );

        const result = await verifyInternalToken(token);
        expect(result.valid).toBe(true);
        expect(result.orgId).toBeNull();
    });
});

describe('Email sign-in auto-bind', () => {
    it('binds an existing user to the org matching the request host on sign-in', async () => {
        const email = `signin-bind-${Date.now()}@example.com`;
        const password = 'SecureTestPass123!';

        const { host: company2Host, slug: company2Slug } = getHostAndSlugForCompany();

        // Create user via admin API (not via sign-up from a tenant host)
        const owner = await createUserWithToken(`signin-bind-owner-${Date.now()}@example.com`);
        const org = await createOrg(company2Host, company2Slug, owner.userId);

        // Create the target user via admin API so they start with no org binding
        await createUserWithToken(email, password, '10.0.7.9');

        // Now sign in from the tenant host — auto-bind should fire
        const { token } = await signInViaEmail(email, password, company2Host, '10.0.7.4');

        const result = await verifyInternalToken(token);
        expect(result.valid).toBe(true);
        expect(result.orgId).toBe(org.id);
        expect(result.role).toBe('member');
    });

    it('keeps org context isolated when the same email signs in from two tenants', async () => {
        const email = `cross-tenant-${Date.now()}@example.com`;
        const password = 'SecureTestPass123!';

        // Org owner
        const owner = await createUserWithToken(`cross-tenant-owner-${Date.now()}@example.com`);

        const { host: company1Host, slug: company1Slug } = getHostAndSlugForCompany();
        const { host: company2Host, slug: company2Slug } = getHostAndSlugForCompany();
        console.log('company1Host', company1Host);
        console.log('company2Host', company2Host);

        const company1Org = await createOrg(company1Host, company1Slug, owner.userId);
        const company2Org = await createOrg(company2Host, company2Slug, owner.userId);

        // Sign up from company1 (auto-binds to company1 org)
        const { token: token1 } = await signUpViaEmail(email, password, company1Host, '10.0.7.5');
        const result1 = await verifyInternalToken(token1);
        expect(result1.valid).toBe(true);
        expect(result1.orgId).toBe(company1Org.id);
        expect(result1.role).toBe('member');

        // Sign in from company2 (auto-binds to company2 org in the new session)
        const { token: token2 } = await signInViaEmail(email, password, company2Host, '10.0.7.6');
        const result2 = await verifyInternalToken(token2);
        expect(result2.valid).toBe(true);
        expect(result2.orgId).toBe(company2Org.id);
        expect(result2.role).toBe('member');

        // Original token still maps to company1
        const result1Again = await verifyInternalToken(token1);
        expect(result1Again.orgId).toBe(company1Org.id);

        // Clean up unused orgs (no-op — DB is ephemeral per test run)
        void company1Org;
        void company2Org;
    });

    it('is idempotent — signing in again from the same host does not break the session', async () => {
        const email = `idempotent-${Date.now()}@example.com`;
        const password = 'SecureTestPass123!';

        const owner = await createUserWithToken(`idempotent-owner-${Date.now()}@example.com`);
        const { host: company1Host, slug: company1Slug } = getHostAndSlugForCompany();
        const org = await createOrg(company1Host, company1Slug, owner.userId);

        // First sign-up from the tenant host
        const { token: firstToken } = await signUpViaEmail(email, password, company1Host, '10.0.7.7');
        const first = await verifyInternalToken(firstToken);
        expect(first.orgId).toBe(org.id);

        // Sign in again from the same host — user is already a member, should succeed
        const { token: secondToken } = await signInViaEmail(email, password, company1Host, '10.0.7.8');
        const second = await verifyInternalToken(secondToken);
        expect(second.valid).toBe(true);
        expect(second.orgId).toBe(org.id);
        expect(second.role).toBe('member');
    });
});
