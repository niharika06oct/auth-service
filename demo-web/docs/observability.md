# Observability

Firebase Analytics, Remote Config, A/B experiments, and Performance Monitoring — wired up with the stock Firebase SDKs. The integration is intentionally scoped to the **playground harness only**. There's no real `/pricing` route — experimentation lives at [/playground/observability](../src/routes/playground/observability.tsx).

## Ad blockers

The SDKs talk directly to `googletagmanager.com`, `google-analytics.com`, and `firebaselogging[-pa].googleapis.com`. Ad blockers (uBlock Origin, Brave Shields, Firefox strict tracking protection) will block these requests, which means we lose analytics + experiment exposure for those users. We accept that. A previous iteration shipped a same-origin reverse proxy plus a head-injected `fetch` / XHR / `sendBeacon` rewriter to dodge blockers; the trade-offs (incorrect client geolocation on `/g/collect`, fragility against Firebase SDK upgrades, undocumented Performance endpoints, consent / TOS gray area) outweighed the recovered traffic.

## TL;DR

- Lazy Firebase singletons: [src/lib/firebase.ts](../src/lib/firebase.ts) — `getAnalyticsLazy()`, `getRemoteConfigLazy()`, `getPerformanceLazy()`.
- Hydration bootstrap: [src/lib/observability-bootstrap.ts](../src/lib/observability-bootstrap.ts) — single `useEffect` that initializes Analytics, subscribes to the router, kicks off Remote Config + Performance.
- Experiment helpers: [src/features/experiments/](../src/features/experiments/) — `useFlag`, `useExperiment`, `logExperimentExposure`, `logExperimentConversion`.

## Environment variables

All are optional. Defaults in [src/lib/firebase.ts](../src/lib/firebase.ts) point at the demo's Firebase project so a fresh checkout works without an `.env` file.

| Var | Description |
|---|---|
| `VITE_FIREBASE_API_KEY` | Web API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | `<project>.firebaseapp.com` |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | `<project>.firebasestorage.app` |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Numeric sender ID |
| `VITE_FIREBASE_APP_ID` | App ID (`1:…:web:…`) |
| `VITE_FIREBASE_MEASUREMENT_ID` | GA4 measurement ID (`G-…`) |

## Init order

1. **`initializeAnalytics`** inside `getAnalyticsLazy()` — Firebase loads gtag.js from `googletagmanager.com` itself and starts beaconing to `google-analytics.com/g/collect`. Configured with `send_page_view: false`; the bootstrap effect emits `page_view` manually instead, so leaving auto-page-view on would double-count.
2. **Router page_view subscription** in `useObservabilityBootstrap` — fires `page_view` on initial paint and every `onResolved`.
3. **Performance + Remote Config** kicked off in the background from the same effect. Performance's own SDK takes care of beaconing to `firebaselogging[-pa].googleapis.com`.

## Adding an event

```ts
import { logFirebaseEvent } from '@/lib/firebase';

await logFirebaseEvent('checkout_started', { plan: 'pro' });
```

`logFirebaseEvent` waits for `getAnalyticsLazy()`, dynamic-imports `firebase/analytics`, then calls `logEvent`. SSR-safe (returns immediately when `window` is undefined).

## Adding a flag

1. In Firebase Console → Remote Config, define a parameter (e.g. `pricing_anchor`, type `String`, default `control`).
2. Read it from a component:
   ```tsx
   import { useFlag } from '@/features/experiments/use-flag';

   const showBanner = useFlag('promo_banner_enabled', 'boolean', false);
   ```
3. Until activation finishes, the hook serves the default. After `fetchAndActivate` resolves the component re-renders.

## Adding an experiment

The convention: **the experiment ID equals the Remote Config parameter key**. Variants are encoded as a string parameter whose values match the keys in the variant record.

```tsx
import { useExperiment } from '@/features/experiments/use-experiment';
import { logExperimentConversion } from '@/features/experiments/firebase-experiments';

const { variant, node } = useExperiment(
    'pricing_anchor',
    {
        control: <span>$29/mo</span>,
        anchor_high: <span><s>$49</s> $29/mo</span>,
    },
    'control',
);

return (
    <div>
        {node}
        <button onClick={() => logExperimentConversion('pricing_anchor', variant)}>
            Buy
        </button>
    </div>
);
```

`useExperiment` fires `experiment_exposure` once per mount with `{ experiment_id, variant }`. `logExperimentConversion` fires `experiment_conversion` with the same dimensions.

### Firebase Console-side setup (required)

Code alone won't show variants in the experiment results dashboard. To wire conversion attribution:

1. Firebase Console → A/B Testing → **Create experiment** → **Remote Config**.
2. Pick the parameter (e.g. `pricing_anchor`).
3. Define variants: `control`, `anchor_high`, etc. — keys must match what `useExperiment` passes.
4. **Goal metric:** select the GA4 conversion event. For our convention, mark `experiment_conversion` as a conversion in GA4 first (Admin → Events → toggle Mark as conversion).
5. **Activation event:** `experiment_exposure` (the auto-fired event from `useExperiment`).
6. Targeting / traffic split / start.

Without the Firebase Console step, `experiment_exposure` and `experiment_conversion` events still land in GA4 — they just won't be attributed to a specific Console-managed experiment.

## Verification checklist

- **Network:** in a clean browser without an ad blocker, DevTools → Network should show `https://www.googletagmanager.com/gtag/js?id=G-…` (200), `https://www.google-analytics.com/g/collect…` POSTs, and traffic to `firebaselogging[-pa].googleapis.com`. Repeat with uBlock Origin enabled and confirm the app still renders normally — only the analytics calls are blocked.
- **First-party cookies:** `_ga` / `_ga_*` set on the app's own origin via `document.cookie` (gtag.js writes them).
- **DebugView:** Firebase Console → Analytics → DebugView shows the events landing within ~10 seconds. Use the GA4 debug extension or append `?debug_mode=1` to the URL.
- **Remote Config:** flip a flag in Firebase Console, hard-refresh, confirm the playground viewer table reflects the new value (and the demo `playground_demo_flag` badge flips).
- **Performance:** Firebase Console → Performance — page-load and HTTP/S traces appear within ~30 minutes.

## User identity hand-off

Anonymous → logged-in identity is wired via [src/features/auth/use-firebase-identity-sync.ts](../src/features/auth/use-firebase-identity-sync.ts), mounted once at the root. On login it calls `setUserId` + `setUserProperties` (`is_authenticated`, `email_verified`, `has_2fa`, `has_phone`) and triggers `refetchRemoteConfig` so audience-targeted parameters re-evaluate. On logout it clears `user_id` but leaves the gtag `client_id` cookie alone so future logins on the same device re-stitch.

GA4 has two parallel identifiers — a per-browser `client_id` (always present) and an auth-tied `user_id` (set by us). Variant assignment in Remote Config / A/B Testing is sticky to the **Firebase Installation ID** (a third, device-level ID), so a user keeps their variant across login/logout on the same device but rolls fresh on a new device. Audience targeting (e.g. "logged-in only") works against user properties — until `setUserProperties` runs, the user is in the unknown bucket.

**Required GA4 console setting:** for pre-login events to stitch into the same user post-login, set Admin → Reporting Identity → **Blended** or **Observed** (User-ID + Device + Modeling). The default "Device" mode ignores `user_id` for identity resolution.

## Pitfalls (don't regress)

- **Never** import `firebase/analytics`, `firebase/remote-config`, or `firebase/performance` at module top level — they touch `window`/`navigator`/`IndexedDB` and break SSR.
- `send_page_view: false` is mandatory once the router emits its own `page_view`.
- StrictMode-safe singletons require **module-level** caches (`let analyticsPromise: Promise…`), not just `useRef`.
- `firebase/performance` v0.7.x has no `isSupported()` — use try/catch in the lazy getter.
