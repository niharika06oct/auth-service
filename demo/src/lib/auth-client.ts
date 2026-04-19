import { createAuthClient } from 'better-auth/react';
import { phoneNumberClient, twoFactorClient, organizationClient } from 'better-auth/client/plugins';

// baseURL is always the app's own origin. In dev, Vite proxies /api/auth/*
// to the auth-service so the browser sees it as same-origin — exactly how
// a production reverse proxy (nginx/Caddy) works.
export const authClient = createAuthClient({
    baseURL: typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3001',
    plugins: [phoneNumberClient(), twoFactorClient(), organizationClient()],
});

export type Session = typeof authClient.$Infer.Session;
