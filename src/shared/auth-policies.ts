export const PASSWORD_MIN_LENGTH = 12;

export interface PasswordRule {
    id: string;
    label: string;
    re: RegExp;
}

export const PASSWORD_RULES: PasswordRule[] = [
    {
        id: 'length',
        label: `At least ${PASSWORD_MIN_LENGTH} characters`,
        re: new RegExp(`^.{${PASSWORD_MIN_LENGTH},}$`),
    },
    { id: 'lower', label: 'One lowercase letter', re: /[a-z]/ },
    { id: 'upper', label: 'One uppercase letter', re: /[A-Z]/ },
    { id: 'number', label: 'One number', re: /[0-9]/ },
    { id: 'special', label: 'One special character', re: /[^a-zA-Z0-9]/ },
];

export function getFailedPasswordRule(password: string): PasswordRule | null {
    for (const rule of PASSWORD_RULES) {
        if (!rule.re.test(password)) {
            return rule;
        }
    }
    return null;
}

export function isPasswordComplexityValid(password: string): boolean {
    return getFailedPasswordRule(password) === null;
}

/** Matches Indian mobile numbers only: +91 followed by a digit 6-9 then 9 more */
export const INDIAN_MOBILE_RE = /^\+91[6-9]\d{9}$/;

export function isValidIndianMobile(phone: string): boolean {
    return INDIAN_MOBILE_RE.test(phone);
}
