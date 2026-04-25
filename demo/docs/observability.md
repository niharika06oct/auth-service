# Observability

Firebase Analytics, Remote Config, A/B experiments, and Performance Monitoring — all routed through a same-origin `/_a` proxy so adblockers and tracker-blocking browsers (Brave, Firefox strict, uBlock, AdGuard) can't drop them.

The integration is intentionally scoped to the **playground harness only**. There's no real `/pricing` route — experimentation lives at [/playground/observability](../src/routes/playground/observability.tsx).

## TL;DR

- Custom server entry: [src/server.ts](../src/server.ts) — proxies `/_a/g/*` and `/_a/gtag/*` to Google's collect + tag-manager hosts.
- Vite dev mirror: [vite.config.ts](../vite.config.ts) — same prefix/target rules so dev URLs match prod.
- Lazy Firebase singletons: [src/lib/firebase.ts](../src/lib/firebase.ts) — `getAnalyticsLazy()`, `getRemoteConfigLazy()`, `getPerformanceLazy()`.
- Hydration bootstrap: [src/lib/observability-bootstrap.ts](../src/lib/observability-bootstrap.ts) — single `useEffect` that initializes Analytics, subscribes to the router, kicks off Remote Config + Performance.
- Experiment helpers: [src/features/experiments/](../src/features/experiments/) — `useFlag`, `useExperiment`, `logExperimentExposure`, `logExperimentConversion`.
- Inline `<head>` scripts in [src/routes/__root.tsx](../src/routes/__root.tsx) — pre-stage `dataLayer` + same-origin `gtag.js`.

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

The first beacon must already know its same-origin transport, otherwise gtag.js will POST to `google-analytics.com` once before the override applies and adblockers will drop it. The order below is load-bearing — don't reshuffle.

1. **Inline pre-bootstrap** in `<head>` (`OBSERVABILITY_INIT_SCRIPT` in [__root.tsx](../src/routes/__root.tsx)):
   ```js
   window.dataLayer = window.dataLayer || [];
   function gtag(){ dataLayer.push(arguments); }
   gtag('js', new Date());
   gtag('config', 'G-…', { transport_url: location.origin + '/_a', send_page_view: false });
   ```
   Runs before any other JS. Stages the config call so it's queued when gtag.js loads.

2. **Same-origin gtag.js** declared via TanStack Router's `head().scripts`:
   ```html
   <script src="/_a/gtag/js?id=G-…" async></script>
   ```
   The dev proxy (Vite) and prod proxy (`src/server.ts`) both rewrite this to `https://www.googletagmanager.com/gtag/js?id=G-…`.

3. **`initializeAnalytics`** inside `getAnalyticsLazy()` — registers Firebase against the same `dataLayer` with matching `transport_url`. Idempotent.

4. **Router page_view subscription** in `useObservabilityBootstrap` — fires `page_view` on initial paint and every `onResolved`. `send_page_view: false` above is mandatory; without it gtag double-counts.

5. **Performance + Remote Config** kicked off in the background from the same effect.

## Proxy mapping

Both the Vite dev proxy and the production server entry implement the same prefix → upstream mapping:

| Same-origin path | Upstream | Purpose |
|---|---|---|
| `/_a/g/collect…` | `https://www.google-analytics.com/g/collect…` | GA4 event POSTs |
| `/_a/g/…` | `https://www.google-analytics.com/…` | All other `/g/*` collector endpoints |
| `/_a/gtag/js…` | `https://www.googletagmanager.com/gtag/js…` | gtag.js script |
| `/_a/gtm.js` | `https://www.googletagmanager.com/gtm.js` | (unused today, kept for parity) |

### Prod server (`src/server.ts`)

- Wraps `createStartHandler(defaultStreamHandler)` with a custom `fetch` that intercepts `/_a/*` first and falls through to TanStack Start otherwise.
- **Forwards** only: `user-agent`, `accept`, `accept-language`, `accept-encoding`, `content-type`, `content-length`, `referer`, `origin`. Everything else (including `cookie` and `host`) is stripped.
- **Appends** the inbound IP to `x-forwarded-for` (preserves any chain set by the upstream reverse proxy).
- **Strips** `set-cookie` from the upstream response — Google must not be able to set first-party cookies on our origin via the proxy.

### Dev proxy (`vite.config.ts`)

`/_a/gtag` MUST be declared before `/_a/g/` — Vite's `doesProxyContextMatchUrl` uses a string `startsWith` comparison, and `/_a/g` is a prefix of `/_a/gtag`. The trailing slash on `/_a/g/` for the collect rule keeps the two from colliding.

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

- **Adblock test:** With uBlock Origin enabled in Brave/Firefox, navigate the app + fire events from `/playground/observability`. Network tab should show `POST /_a/g/collect` only. Zero blocked rows for `google-analytics.com` or `googletagmanager.com`.
- **First-party cookies:** `_ga` / `_ga_*` set on the app's own origin, not on `.google-analytics.com`.
- **DebugView:** Firebase Console → Analytics → DebugView shows the events landing within ~10 seconds.
- **Remote Config:** flip a flag in Firebase Console, hard-refresh, confirm the playground viewer table reflects the new value (and the demo `playground_demo_flag` badge flips).
- **Performance:** Firebase Console → Performance — page-load and HTTP/S traces appear within ~30 minutes.

## Pitfalls (don't regress)

- **Never** import `firebase/analytics`, `firebase/remote-config`, or `firebase/performance` at module top level — they touch `window`/`navigator`/`IndexedDB` and break SSR.
- The inline pre-bootstrap script + same-origin `<script src="/_a/gtag/js…">` must run before `initializeAnalytics`, or the very first beacon escapes the proxy.
- Strip `cookie` and `host` in the prod proxy. Never forward auth cookies to Google.
- `send_page_view: false` is mandatory once the router emits its own `page_view`.
- StrictMode-safe singletons require **module-level** caches (`let analyticsPromise: Promise…`), not just `useRef`.
- Vite dev proxy: `/_a/gtag` must be declared before `/_a/g/`, and the collect rule needs the trailing slash.
- `firebase/performance` v0.7.x has no `isSupported()` — use try/catch in the lazy getter.
