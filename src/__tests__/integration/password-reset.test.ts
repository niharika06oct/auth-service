import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';
import { sentEmails } from '../../lib/email.js';
import { env } from '../../lib/env.js';
import { createUserWithToken } from '../helpers/auth-helpers.js';

const TEST_REQUEST_ORIGIN = new URL(env.BETTER_AUTH_URL).origin;

describe('Email password reset', () => {
    it('sends a reset-password email for an existing user', async () => {
        const email = `reset-${Date.now()}@example.com`;
        await createUserWithToken(email, 'SecureTestPass123!', '10.0.8.1');

        const emailCountBefore = sentEmails.length;
        const redirectTo = 'http://localhost:3000/reset-password';

        const res = await app.request('/api/auth/request-password-reset', {
            method: 'POST',
            headers: {
                'content-type': 'application/json',
                origin: TEST_REQUEST_ORIGIN,
            },
            body: JSON.stringify({ email, redirectTo }),
        });

        expect(res.status).toBe(200);
        expect(await res.json()).toEqual({
            status: true,
            message: 'If this email exists in our system, check your email for the reset link',
        });

        const resetEmail = sentEmails
            .slice(emailCountBefore)
            .find((entry) => entry.to === email && entry.subject === 'Reset your CB password');

        expect(resetEmail).toBeDefined();
        expect(resetEmail?.text).toContain('reset your password');
        expect(resetEmail?.text).toContain('/api/auth/reset-password/');
        expect(resetEmail?.text).toContain(encodeURIComponent(redirectTo));
        expect(resetEmail?.html).toContain('/api/auth/reset-password/');
        expect(resetEmail?.html).toContain(encodeURIComponent(redirectTo));
    });
});
