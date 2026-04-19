import { describe, expect, it } from 'vitest';
import {
    INDIAN_MOBILE_RE,
    PASSWORD_RULES,
    getFailedPasswordRule,
    isPasswordComplexityValid,
    isValidIndianMobile,
} from '../../shared/auth-policies.js';

describe('auth policies', () => {
    describe('password complexity', () => {
        it('returns null when all password rules pass', () => {
            const password = 'StrongPass123!';
            expect(getFailedPasswordRule(password)).toBeNull();
            expect(isPasswordComplexityValid(password)).toBe(true);
        });

        it.each([
            {
                name: 'length',
                password: 'Ab1!',
                expectedRuleId: 'length',
            },
            {
                name: 'lowercase',
                password: 'STRONGPASS123!',
                expectedRuleId: 'lower',
            },
            {
                name: 'uppercase',
                password: 'strongpass123!',
                expectedRuleId: 'upper',
            },
            {
                name: 'number',
                password: 'StrongPassword!',
                expectedRuleId: 'number',
            },
            {
                name: 'special character',
                password: 'StrongPassword123',
                expectedRuleId: 'special',
            },
        ])('returns the first failed rule for missing $name', ({ password, expectedRuleId }) => {
            expect(getFailedPasswordRule(password)?.id).toBe(expectedRuleId);
            expect(isPasswordComplexityValid(password)).toBe(false);
        });

        it('exports an ordered password rules list used by frontend and backend', () => {
            expect(PASSWORD_RULES.map((rule) => rule.id)).toEqual(['length', 'lower', 'upper', 'number', 'special']);
        });
    });

    describe('Indian mobile validation', () => {
        it('accepts valid Indian E.164 mobile numbers', () => {
            expect(INDIAN_MOBILE_RE.test('+919876543210')).toBe(true);
            expect(isValidIndianMobile('+919876543210')).toBe(true);
        });

        it.each(['+915012345678', '+910012345678', '9876543210', '+91 9876543210'])(
            'rejects invalid number %s',
            (phone) => {
                expect(INDIAN_MOBILE_RE.test(phone)).toBe(false);
                expect(isValidIndianMobile(phone)).toBe(false);
            }
        );
    });
});
