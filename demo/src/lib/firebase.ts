/// <reference types="vite/client" />
import { initializeApp, type FirebaseApp } from 'firebase/app';
import type { Analytics } from 'firebase/analytics';
import type { RemoteConfig } from 'firebase/remote-config';
import type { FirebasePerformance } from 'firebase/performance';

// Pulled from the project's web-app config in the Firebase console. Override
// per-environment via VITE_FIREBASE_* — the inline defaults keep the demo
// running locally without requiring a .env file.
const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY ?? 'AIzaSyAP-CohzUfYVqGfxj_iB9ZKoRCgVkqJpMo',
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN ?? 'fir-2a1bf.firebaseapp.com',
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID ?? 'fir-2a1bf',
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET ?? 'fir-2a1bf.firebasestorage.app',
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID ?? '1043910344832',
    appId: import.meta.env.VITE_FIREBASE_APP_ID ?? '1:1043910344832:web:73c60690f13f77e3282665',
    measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID ?? 'G-GS09FZXND6',
};

export const FIREBASE_MEASUREMENT_ID = firebaseConfig.measurementId;

let app: FirebaseApp | null = null;
function getApp(): FirebaseApp {
    if (!app) app = initializeApp(firebaseConfig);
    return app;
}

// Module-level promise caches survive React StrictMode's double-effect, since
// `useEffect` may fire twice in dev but our resolved Firebase singletons must
// not.
let analyticsPromise: Promise<Analytics | null> | null = null;
let remoteConfigPromise: Promise<RemoteConfig | null> | null = null;
let performancePromise: Promise<FirebasePerformance | null> | null = null;

// Same-origin proxy paths. Names are deliberately neutral — the previous
// `/_a/gtag/js?id=…` URL still matched uBlock Origin's default filter lists
// despite being same-origin (their rules pattern-match `/gtag/js?id=` and
// `/g/collect` regardless of host). `/_p/s.js` and `/_p/m/…` look like an
// app-specific module path with no recognizable telemetry signature.
//   /_p/s.js?id=…  → googletagmanager.com/gtag/js?id=…   (gtag bootstrap)
//   /_p/m/g/collect → google-analytics.com/g/collect      (GA4 beacons)
//   /_p/fl/…        → firebaselogging.googleapis.com/…   (Performance v0cc)
//   /_p/flp/…       → firebaselogging-pa.googleapis.com/…(Performance firelog)
export const ANALYTICS_PROXY_PATH = '/_p/m';
export const ANALYTICS_SCRIPT_PATH = '/_p/s.js';

export function getAnalyticsLazy(): Promise<Analytics | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (!analyticsPromise) {
        analyticsPromise = (async () => {
            const { isSupported, initializeAnalytics } = await import('firebase/analytics');
            if (!(await isSupported())) return null;
            // Same-origin transport for adblock resistance. The inline bootstrap
            // script (see __root.tsx OBSERVABILITY_INIT_SCRIPT) already pre-set
            // dataLayer + a pending gtag('config', …, { transport_url }) call;
            // initializeAnalytics here registers the same options on the
            // Firebase-managed gtag binding, so the very first network beacon
            // goes through /_p/m/g/collect rather than google-analytics.com.
            return initializeAnalytics(getApp(), {
                config: {
                    transport_url: window.location.origin + ANALYTICS_PROXY_PATH,
                    send_page_view: false,
                },
            });
        })();
    }
    return analyticsPromise;
}

export function getRemoteConfigLazy(): Promise<RemoteConfig | null> {
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (!remoteConfigPromise) {
        remoteConfigPromise = (async () => {
            const { getRemoteConfig } = await import('firebase/remote-config');
            return getRemoteConfig(getApp());
        })();
    }
    return remoteConfigPromise;
}

export function getPerformanceLazy(): Promise<FirebasePerformance | null> {
    // firebase/performance has no isSupported() in v0.7.11, and it throws if
    // the runtime can't host it (in-app webviews, very old Safari). Try/catch
    // is the documented gate.
    if (typeof window === 'undefined') return Promise.resolve(null);
    if (!performancePromise) {
        performancePromise = (async () => {
            try {
                const { getPerformance } = await import('firebase/performance');
                return getPerformance(getApp());
            } catch {
                return null;
            }
        })();
    }
    return performancePromise;
}

export async function logFirebaseEvent(
    name: string,
    params?: Record<string, unknown>,
): Promise<void> {
    const analytics = await getAnalyticsLazy();
    if (!analytics) return;
    const { logEvent } = await import('firebase/analytics');
    logEvent(analytics, name, params);
}
