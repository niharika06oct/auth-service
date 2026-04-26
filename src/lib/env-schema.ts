import { z } from 'zod';
import { normalizeHost } from './host.js';

export interface ParsedServiceApiKey {
    id: string;
    key: string;
}

export function parseNormalizedHostList(input?: string): string[] {
    if (!input) return [];

    return input
        .split(',')
        .map((entry) => normalizeHost(entry))
        .filter(Boolean);
}

export function parseServiceApiKeys(input?: string): ParsedServiceApiKey[] {
    if (!input) return [];

    return input
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean)
        .map((entry, index) => {
            const separator = entry.indexOf(':');

            if (separator === -1) {
                return {
                    id: `key-${index + 1}`,
                    key: entry,
                };
            }

            const id = entry.slice(0, separator).trim();
            const key = entry.slice(separator + 1).trim();

            return {
                id: id || `key-${index + 1}`,
                key,
            };
        });
}

export const envSchema = z
    .object({
        NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
        PORT: z.coerce.number().int().positive().default(4000),

        // Better Auth
        BETTER_AUTH_SECRET: z.string().min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
        BETTER_AUTH_URL: z.string().url(),

        // Comma-separated tenant hostnames, e.g. "tenant1.com,tenant2.com,*.preview.example.com"
        ALLOWED_HOSTS: z
            .string()
            .optional()
            .transform((s) =>
                s
                    ? s
                          .split(',')
                          .map((h) => h.trim())
                          .filter(Boolean)
                    : []
            ),

        // Database
        // z.string().url() rejects passwords that contain raw base64 characters
        // (+, /, =). We normalise the userinfo before parsing so that passwords
        // like "abc+def/ghi=" are accepted without requiring the caller to
        // percent-encode them manually.
        DATABASE_URL: z.string().refine(
            (url) => {
                try {
                    new URL(url);
                    return true;
                } catch {
                    // Re-try after percent-encoding each part of "user:password"
                    const match = url.match(/^([a-zA-Z][a-zA-Z0-9+\-.]*:\/\/)([^@]+)@(.+)$/);
                    if (!match) return false;
                    try {
                        const [, scheme, userinfo, rest] = match;
                        const encodedUserinfo = userinfo
                            .split(':')
                            .map((part) => encodeURIComponent(part))
                            .join(':');
                        new URL(`${scheme}${encodedUserinfo}@${rest}`);
                        return true;
                    } catch {
                        return false;
                    }
                }
            },
            { message: 'Invalid URL' }
        ),

        // SMS provider (MSG91 — required in production for phone OTP)
        MSG91_API_KEY: z.string().optional(),
        MSG91_SENDER_ID: z.string().optional(),
        MSG91_TEMPLATE_ID: z.string().optional(),

        // Email (Resend — for password reset + org invitations)
        RESEND_API_KEY: z.string().optional(),
        FROM_EMAIL: z.string().email().default('auth@noreply.example.com'),

        // OAuth providers (optional, enable per deployment)
        GOOGLE_CLIENT_ID: z.string().optional(),
        GOOGLE_CLIENT_SECRET: z.string().optional(),
        GITHUB_CLIENT_ID: z.string().optional(),
        GITHUB_CLIENT_SECRET: z.string().optional(),

        // API key used by other internal services to call /internal/* endpoints
        AUTH_SERVICE_API_KEY: z.string().min(32, 'AUTH_SERVICE_API_KEY must be at least 32 characters').optional(),
        // Comma-separated list of internal service keys.
        // Supports either:
        //   - "<key>"
        //   - "<service-id>:<key>"
        // Example:
        //   AUTH_SERVICE_API_KEYS=backend:base64key,crawler:base64key
        AUTH_SERVICE_API_KEYS: z
            .string()
            .optional()
            .transform((s) => parseServiceApiKeys(s)),

        // Comma-separated list of hosts that should not auto-bind on auth flows.
        // Auto-bind otherwise defaults to resolving the org by the request host.
        SKIP_AUTO_BIND_ORGS: z
            .string()
            .optional()
            .transform((s) => parseNormalizedHostList(s)),
    })
    .superRefine((data, ctx) => {
        const hasLegacyKey = Boolean(data.AUTH_SERVICE_API_KEY);
        const hasKeyList = data.AUTH_SERVICE_API_KEYS.length > 0;

        if (!hasLegacyKey && !hasKeyList) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['AUTH_SERVICE_API_KEY'],
                message: 'Set AUTH_SERVICE_API_KEY or AUTH_SERVICE_API_KEYS with at least one key',
            });
        }

        for (const [index, keyEntry] of data.AUTH_SERVICE_API_KEYS.entries()) {
            if (keyEntry.key.length < 32) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['AUTH_SERVICE_API_KEYS', index],
                    message: `Internal key "${keyEntry.id}" must be at least 32 characters`,
                });
            }
        }

        const seenSkippedAutoBindHosts = new Set<string>();
        for (const [index, host] of data.SKIP_AUTO_BIND_ORGS.entries()) {
            if (!host) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['SKIP_AUTO_BIND_ORGS', index],
                    message: 'Skipped auto-bind host is empty or invalid',
                });
            }

            if (seenSkippedAutoBindHosts.has(host)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ['SKIP_AUTO_BIND_ORGS', index],
                    message: `Duplicate skipped auto-bind host "${host}"`,
                });
            }
            seenSkippedAutoBindHosts.add(host);
        }

        if (data.NODE_ENV !== 'production') return;

        if (!data.BETTER_AUTH_URL.startsWith('https://')) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['BETTER_AUTH_URL'],
                message: 'BETTER_AUTH_URL must use https in production',
            });
        }

        if (data.ALLOWED_HOSTS.length === 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['ALLOWED_HOSTS'],
                message: 'ALLOWED_HOSTS must include at least one trusted tenant host in production',
            });
        }

        if (!data.MSG91_API_KEY || !data.MSG91_SENDER_ID || !data.MSG91_TEMPLATE_ID) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['MSG91_API_KEY'],
                message: 'MSG91_API_KEY, MSG91_SENDER_ID, and MSG91_TEMPLATE_ID are required in production',
            });
        }

        if (!data.RESEND_API_KEY) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ['RESEND_API_KEY'],
                message: 'RESEND_API_KEY is required in production',
            });
        }
    });

export type EnvSchema = z.infer<typeof envSchema>;

export function parseEnv(rawEnv: NodeJS.ProcessEnv) {
    return envSchema.safeParse(rawEnv);
}
