import { env } from './env.js';

export interface EmailOptions {
    to: string;
    subject: string;
    text: string;
    html?: string;
}

/**
 * In-memory store used by tests to capture sent emails without hitting Resend.
 */
export const sentEmails: Array<EmailOptions & { sentAt: Date }> = [];

/**
 * Sends a transactional email via Resend.
 *
 * In non-production environments, the message is written to stdout and captured
 * in `sentEmails` for test inspection.
 */
export async function sendEmail(options: EmailOptions): Promise<void> {
    if (env.NODE_ENV !== 'production') {
        console.log(`[Email Mock] To: ${options.to} | Subject: ${options.subject}`);
        sentEmails.push({ ...options, sentAt: new Date() });
        return;
    }

    if (!env.RESEND_API_KEY) {
        throw new Error('RESEND_API_KEY is required in production');
    }

    const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.RESEND_API_KEY}`,
        },
        body: JSON.stringify({
            from: env.FROM_EMAIL,
            to: options.to,
            subject: options.subject,
            text: options.text,
            html: options.html,
        }),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`Resend API error ${response.status}: ${body}`);
    }
}
