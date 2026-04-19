import { createHmac } from 'node:crypto';

export function buildPhoneTempEmail(secret: string, phone: string): string {
    const digest = createHmac('sha256', secret).update(phone).digest('hex').slice(0, 24);
    return `phone-${digest}@phone.cb.internal`;
}
