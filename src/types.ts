import type { auth } from './auth.js';

// Infer session and user types from the configured Better Auth instance so that
// plugin-extended fields (org membership, 2FA, etc.) are always in sync.
export type Auth = typeof auth;
export type Session = typeof auth.$Infer.Session.session;
export type User = typeof auth.$Infer.Session.user;

/** Response shape returned by POST /internal/verify */
export interface VerifyResponse {
    valid: boolean;
    userId?: string;
    /** Active organization ID, null if the session has no active org */
    orgId?: string | null;
    /** Organization role: "owner" | "admin" | "member"; null when no active org */
    role?: string | null;
}
