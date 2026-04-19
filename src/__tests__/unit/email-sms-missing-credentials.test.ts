/**
 * Unit tests covering the early-throw paths in the production branch of
 * email.ts and sms.ts when required credentials are absent.
 *
 * Uses a separate file from email-sms-production.test.ts so each file can
 * supply a different vi.mock factory for the env module without conflicting.
 */

import { describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/env.js', () => ({
    env: {
        NODE_ENV: 'production',
        RESEND_API_KEY: undefined,
        FROM_EMAIL: 'auth@example.com',
        MSG91_API_KEY: undefined,
        MSG91_SENDER_ID: undefined,
        MSG91_TEMPLATE_ID: undefined,
    },
}));

import { sendEmail } from '../../lib/email.js';
import { smsSend } from '../../lib/sms.js';

describe('sendEmail — missing RESEND_API_KEY', () => {
    it('throws immediately without making a network request', async () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal('fetch', fetchSpy);

        await expect(sendEmail({ to: 'a@b.com', subject: 'S', text: 'T' })).rejects.toThrow(
            'RESEND_API_KEY is required in production'
        );

        expect(fetchSpy).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});

describe('smsSend — missing MSG91 credentials', () => {
    it('throws immediately without making a network request', async () => {
        const fetchSpy = vi.fn();
        vi.stubGlobal('fetch', fetchSpy);

        await expect(smsSend('+919876543210', '123456')).rejects.toThrow(
            'MSG91_API_KEY, MSG91_SENDER_ID, and MSG91_TEMPLATE_ID are required in production'
        );

        expect(fetchSpy).not.toHaveBeenCalled();
        vi.unstubAllGlobals();
    });
});
