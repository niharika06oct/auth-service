import { env } from './env.js';

/**
 * In-memory store used by tests to capture sent OTPs without hitting MSG91.
 * Tests can inspect `sentOtps` to verify the correct code was issued.
 */
export const sentOtps: Array<{ phoneNumber: string; code: string; sentAt: Date }> = [];

/**
 * Sends a one-time password via SMS.
 *
 * In non-production environments, the message is written to stdout and captured
 * in `sentOtps` for test inspection.
 */
export async function smsSend(phoneNumber: string, code: string): Promise<void> {
    if (env.NODE_ENV !== 'production') {
        console.log(`[SMS Mock] To: ${phoneNumber}`);
        sentOtps.push({ phoneNumber, code, sentAt: new Date() });
        return;
    }

    if (!env.MSG91_API_KEY || !env.MSG91_SENDER_ID || !env.MSG91_TEMPLATE_ID) {
        throw new Error('MSG91_API_KEY, MSG91_SENDER_ID, and MSG91_TEMPLATE_ID are required in production');
    }

    // MSG91 — native DLT support required for Indian numbers
    const response = await fetch('https://api.msg91.com/api/v5/otp', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            authkey: env.MSG91_API_KEY,
        },
        body: JSON.stringify({
            template_id: env.MSG91_TEMPLATE_ID,
            mobile: phoneNumber,
            authkey: env.MSG91_API_KEY,
            otp: code,
            sender: env.MSG91_SENDER_ID,
        }),
    });

    if (!response.ok) {
        const body = await response.text().catch(() => '');
        throw new Error(`MSG91 API error ${response.status}: ${body}`);
    }
}
