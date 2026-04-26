import { useEffect, useRef } from 'react';
import { authClient } from '@/lib/auth-client';
import { setFirebaseUserId, setFirebaseUserProperties } from '@/lib/firebase';
import { refetchRemoteConfig } from '@/features/experiments/firebase-experiments';

/**
 * Drives the Firebase Analytics + Remote Config identity lifecycle from the
 * better-auth session. Mounted once at the root.
 *
 * On login: stamps `user_id` + a small set of user properties on Analytics,
 * then re-fetches Remote Config so audience-targeted parameters re-evaluate
 * against the new identity.
 *
 * On logout: clears `user_id` (the gtag `client_id` cookie is intentionally
 * left intact so future events on this device can re-stitch when the same
 * user signs back in).
 *
 * The `lastSyncedId` ref guards against re-running on every re-render — only
 * actual identity transitions (anonymous ↔ user, or user A ↔ user B) trigger
 * the side effects.
 */
export function useFirebaseIdentitySync(): void {
    const { data: session, isPending } = authClient.useSession();
    const lastSyncedId = useRef<string | null | undefined>(undefined);

    useEffect(() => {
        if (isPending) return;
        const user = session?.user ?? null;
        const nextId = user?.id ?? null;
        if (lastSyncedId.current === nextId) return;
        lastSyncedId.current = nextId;

        void (async () => {
            if (user) {
                await setFirebaseUserId(user.id);
                await setFirebaseUserProperties({
                    is_authenticated: 'true',
                    email_verified: user.emailVerified ? 'true' : 'false',
                    has_2fa: 'twoFactorEnabled' in user && user.twoFactorEnabled ? 'true' : 'false',
                    has_phone: 'phoneNumber' in user && user.phoneNumber ? 'true' : 'false',
                });
            } else {
                await setFirebaseUserId(null);
                await setFirebaseUserProperties({
                    is_authenticated: 'false',
                    email_verified: null,
                    has_2fa: null,
                    has_phone: null,
                });
            }
            await refetchRemoteConfig();
        })();
    }, [session, isPending]);
}
