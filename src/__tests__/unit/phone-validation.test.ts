import { describe, expect, it } from 'vitest';

/**
 * Mirrors the regex in src/auth.ts.
 * Kept here as a pure constant so the unit tests have zero side-effects.
 */
const INDIAN_MOBILE_RE = /^\+91[6-9]\d{9}$/;

const valid = (phone: string) => INDIAN_MOBILE_RE.test(phone);

describe('Indian mobile number validation (INDIAN_MOBILE_RE)', () => {
    describe('valid numbers', () => {
        it('accepts +91 6XXXXXXXXX', () => {
            expect(valid('+916000000000')).toBe(true);
        });

        it('accepts +91 7XXXXXXXXX', () => {
            expect(valid('+917012345678')).toBe(true);
        });

        it('accepts +91 8XXXXXXXXX', () => {
            expect(valid('+918987654321')).toBe(true);
        });

        it('accepts +91 9XXXXXXXXX', () => {
            expect(valid('+919999999999')).toBe(true);
        });
    });

    describe('invalid numbers', () => {
        it('rejects numbers starting with 5 (not a valid mobile prefix)', () => {
            expect(valid('+915012345678')).toBe(false);
        });

        it('rejects numbers starting with 0', () => {
            expect(valid('+910012345678')).toBe(false);
        });

        it('rejects numbers without +91 country code', () => {
            expect(valid('9876543210')).toBe(false);
        });

        it('rejects numbers with wrong country code', () => {
            expect(valid('+449876543210')).toBe(false);
        });

        it('rejects numbers that are too short (9 digits after prefix)', () => {
            expect(valid('+91912345678')).toBe(false);
        });

        it('rejects numbers that are too long (11 digits after prefix)', () => {
            expect(valid('+9191234567890')).toBe(false);
        });

        it('rejects empty string', () => {
            expect(valid('')).toBe(false);
        });

        it('rejects non-numeric characters', () => {
            expect(valid('+91987654321A')).toBe(false);
        });

        it('rejects landline-style numbers with STD code', () => {
            expect(valid('+911123456789')).toBe(false);
        });

        it('rejects E.164 numbers with spaces', () => {
            expect(valid('+91 9876543210')).toBe(false);
        });
    });
});
