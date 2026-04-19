/**
 * Unit tests for the production-only branches of email.ts and sms.ts.
 *
 * The non-production (mock) path is already covered by integration tests via
 * `sentEmails` / `sentOtps` assertions. These tests focus on the HTTP request
 * paths that are gated behind `env.NODE_ENV === 'production'`.
 *
 * The env module is mocked at the module system level so the production branch
 * is taken without importing the real env.ts (which calls process.exit on
 * invalid env).
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../lib/env.js', () => ({
    env: {
        NODE_ENV: 'production',
        RESEND_API_KEY: 'test-resend-key',
        FROM_EMAIL: 'auth@example.com',
        MSG91_API_KEY: 'test-msg91-key',
        MSG91_SENDER_ID: 'TEST_SENDER',
        MSG91_TEMPLATE_ID: 'tmpl-123',
    },
}));

import { sendEmail } from '../../lib/email.js';
import { smsSend } from '../../lib/sms.js';

const emailOptions = {
    to: 'user@example.com',
    subject: 'Test subject',
    text: 'Hello from test',
    html: '<p>Hello from test</p>',
};

describe('sendEmail — production branch', () => {
    let mockFetch: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        mockFetch = vi.fn();
        vi.stubGlobal('fetch', mockFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('calls the Resend API with correct headers and body on success', async () => {
        mockFetch.mockResolvedValue({ ok: true } as Response);

        await sendEmail(emailOptions);

        expect(mockFetch).toHaveBeenCalledOnce();
        const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.resend.com/emails');
        expect((init.headers as Record<string, string>)['Authorization']).toBe('Bearer test-resend-key');
        const body = JSON.parse(init.body as string) as Record<string, unknown>;
        expect(body.to).toBe('user@example.com');
        expect(body.from).toBe('auth@example.com');
        expect(body.subject).toBe('Test subject');
    });

    it('throws when the Resend API returns a non-OK response', async () => {
        mockFetch.mockResolvedValue({
            ok: false,
            status: 422,
            text: () => Promise.resolve('Unprocessable Entity'),
        } as unknown as Response);

        await expect(sendEmail(emailOptions)).rejects.toThrow('Resend API error 422: Unprocessable Entity');
    });

    it('falls back to an empty string when response.text() rejects', async () => {
        mockFetch.mockResolvedValue({
            ok: false,
            status: 500,
            text: () => Promise.reject(new Error('read error')),
        } as unknown as Response);

        await expect(sendEmail(emailOptions)).rejects.toThrow('Resend API error 500: ');
    });
});

describe('smsSend — production branch', () => {
    let mockFetch: ReturnType<typeof vi.fn>;

    beforeEach(() => {
        mockFetch = vi.fn();
        vi.stubGlobal('fetch', mockFetch);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('calls the MSG91 API with correct headers and body on success', async () => {
        mockFetch.mockResolvedValue({ ok: true } as Response);

        await smsSend('+919876543210', '123456');

        expect(mockFetch).toHaveBeenCalledOnce();
        const [url, init] = mockFetch.mock.calls[0] as [string, RequestInit];
        expect(url).toBe('https://api.msg91.com/api/v5/otp');
        expect((init.headers as Record<string, string>)['authkey']).toBe('test-msg91-key');
        const body = JSON.parse(init.body as string) as Record<string, unknown>;
        expect(body.mobile).toBe('+919876543210');
        expect(body.otp).toBe('123456');
        expect(body.template_id).toBe('tmpl-123');
        expect(body.sender).toBe('TEST_SENDER');
    });

    it('throws when the MSG91 API returns a non-OK response', async () => {
        mockFetch.mockResolvedValue({
            ok: false,
            status: 400,
            text: () => Promise.resolve('Bad Request'),
        } as unknown as Response);

        await expect(smsSend('+919876543210', '000000')).rejects.toThrow('MSG91 API error 400: Bad Request');
    });

    it('falls back to an empty string when response.text() rejects', async () => {
        mockFetch.mockResolvedValue({
            ok: false,
            status: 503,
            text: () => Promise.reject(new Error('stream error')),
        } as unknown as Response);

        await expect(smsSend('+919876543210', '111111')).rejects.toThrow('MSG91 API error 503: ');
    });
});
