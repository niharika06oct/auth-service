/// <reference types="vite/client" />
import { useEffect } from 'react';
import { useRouter } from '@tanstack/react-router';
import { getAnalyticsLazy, getPerformanceLazy, logFirebaseEvent } from '@/lib/firebase';
import { activateRemoteConfig } from '@/features/experiments/firebase-experiments';

/**
 * Single hydration effect that owns Firebase observability bootstrap.
 *
 * Runs once per page load (StrictMode-safe via the module-level `started`
 * latch + the singleton promise caches inside `firebase.ts`). Subsequent
 * commits no-op.
 *
 * Order:
 *  1. The inline OBSERVABILITY_INIT_SCRIPT in __root.tsx has already pre-set
 *     dataLayer with `transport_url` before this effect runs.
 *  2. `getAnalyticsLazy()` resolves Firebase Analytics with matching options.
 *  3. Subscribe to the router so SPA navigations also fire `page_view`. The
 *     initial paint also gets a page_view (subscriber fires on the first
 *     `onResolved` after hydration).
 */
let started = false;

export function useObservabilityBootstrap(): void {
    const router = useRouter();
    useEffect(() => {
        if (started) return;
        started = true;

        void (async () => {
            const analytics = await getAnalyticsLazy();
            if (!analytics) return;

            // Initial page_view + every subsequent SPA route resolution.
            const sendPageView = () => {
                if (typeof window === 'undefined') return;
                void logFirebaseEvent('page_view', {
                    page_path: window.location.pathname + window.location.search,
                    page_location: window.location.href,
                    page_title: document.title,
                });
            };
            sendPageView();
            router.subscribe('onResolved', sendPageView);

            // Kick off Performance + Remote Config activation in the background.
            // Both are non-blocking and gated internally for SSR / unsupported
            // runtimes; we fire-and-forget here to keep the hydration effect
            // synchronous-ish.
            void getPerformanceLazy();
            void activateRemoteConfig();
        })();
    }, [router]);
}
