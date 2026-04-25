# Observability

Firebase Analytics, Remote Config, A/B experiments, and Performance Monitoring — all routed through a same-origin `/_p` proxy so adblockers and tracker-blocking browsers (Brave, Firefox strict, uBlock, AdGuard) can't drop them.

The integration is intentionally scoped to the **playground harness only**. There's no real `/pricing` route — experimentation lives at [/playground/observability](../src/routes/playground/observability.tsx).

## TL;DR

- Custom server entry: [src/server.ts](../src/server.ts) — proxies `/_p/s.js`, `/_p/m/*`, `/_p/fl/*`, `/_p/flp/*` to Google's hosts.
- Vite dev mirror: [vite.config.ts](../vite.config.ts) — same prefix/target rules so dev URLs match prod.
- Lazy Firebase singletons: [src/lib/firebase.ts](../src/lib/firebase.ts) — `getAnalyticsLazy()`, `getRemoteConfigLazy()`, `getPerformanceLazy()`.
- Hydration bootstrap: [src/lib/observability-bootstrap.ts](../src/lib/observability-bootstrap.ts) — single `useEffect` that initializes Analytics, subscribes to the router, kicks off Remote Config + Performance.
- Experiment helpers: [src/features/experiments/](../src/features/experiments/) — `useFlag`, `useExperiment`, `logExperimentExposure`, `logExperimentConversion`.
- Inline `<head>` scripts in [src/routes/__root.tsx](../src/routes/__root.tsx) — pre-stage `dataLayer`, monkey-patch `fetch`/`XHR`/`sendBeacon` for firelog rewriting, same-origin gtag.js.

## Why the path names look obfuscated

uBlock Origin's default lists (EasyPrivacy in particular) pattern-match telemetry **paths**, not just hostnames. A same-origin URL like `/_a/gtag/js?id=G-…` was still being blocked because the substring `/gtag/js?id=` is in the filter set regardless of host. The current scheme uses neutral-looking paths that don't match any default rule:

| Path | Carries |
|---|---|
| `/_p/s.js?id=…` | gtag.js bootstrap script |
| `/_p/m/g/collect…` | GA4 event beacons (`m` for "metrics") |
| `/_p/fl/v0cc/log…` | Firebase Performance — v0cc/log endpoint |
| `/_p/flp/v1/firelog/legacy/log…` | Firebase Performance — firelog endpoint |

The `flp` endpoint hostname (`firebaselogging-pa.googleapis.com`) is even string-obfuscated inside the Firebase Performance SDK to dodge filters, which is a strong tell that Google itself treats this URL as adblock-vulnerable. We rewrite it client-side via the inline bootstrap (see "Init order" below) before any SDK code runs.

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

1. **Inline pre-bootstrap** in `<head>` (`OBSERVABILITY_INIT_SCRIPT` in [__root.tsx](../src/routes/__root.tsx)). Three jobs, all synchronous, before any module JS:
   ```js
   // (a) Pre-stage dataLayer + queue gtag config so the very first beacon
   //     uses the same-origin transport.
   gtag('config', 'G-…', { transport_url: location.origin + '/_p/m', send_page_view: false });
   // (b) Rewrite outgoing telemetry URLs (fetch + XHR.open + sendBeacon).
   //     Catches firebaselogging[-pa].googleapis.com → /_p/fl[p]/…
   // (c) Block Firebase Analytics' duplicate gtag.js injection.
   //     (createElement('script') with TrustedScriptURL handling.)
   ```
   All three patches share the same IIFE — see the comments in `OBSERVABILITY_INIT_SCRIPT`.

2. **Same-origin gtag.js** declared via TanStack Router's `head().scripts`:
   ```html
   <script src="/_p/s.js?id=G-…" async></script>
   ```
   The dev proxy (Vite) and prod proxy (`src/server.ts`) both rewrite this to `https://www.googletagmanager.com/gtag/js?id=G-…`.

3. **`initializeAnalytics`** inside `getAnalyticsLazy()` — registers Firebase against the same `dataLayer` with matching `transport_url`. Idempotent.

4. **Router page_view subscription** in `useObservabilityBootstrap` — fires `page_view` on initial paint and every `onResolved`. `send_page_view: false` above is mandatory; without it gtag double-counts.

5. **Performance + Remote Config** kicked off in the background from the same effect. The fetch/XHR/sendBeacon rewriter from step 1 ensures Performance's hardcoded `firebaselogging[-pa].googleapis.com` requests land at our same-origin proxy.

## Proxy mapping

Both the Vite dev proxy and the production server entry implement the same prefix → upstream mapping:

| Same-origin path | Upstream | Purpose |
|---|---|---|
| `/_p/s.js?id=…` | `https://www.googletagmanager.com/gtag/js?id=…` | gtag.js script |
| `/_p/m/g/collect…` | `https://www.google-analytics.com/g/collect…` | GA4 event POSTs |
| `/_p/m/…` | `https://www.google-analytics.com/…` | All other `/g/*` collector endpoints |
| `/_p/fl/v0cc/log…` | `https://firebaselogging.googleapis.com/v0cc/log…` | Firebase Performance — v0cc/log |
| `/_p/flp/v1/firelog/legacy/log…` | `https://firebaselogging-pa.googleapis.com/v1/firelog/legacy/log…` | Firebase Performance — firelog |

### Prod server (`src/server.ts`)

- Wraps `createStartHandler(defaultStreamHandler)` with a custom `fetch` that intercepts `/_p/*` first and falls through to TanStack Start otherwise.
- **Forwards** only: `user-agent`, `accept`, `accept-language`, `accept-encoding`, `content-type`, `content-length`, `referer`, `origin`. Everything else (including `cookie` and `host`) is stripped.
- **Appends** the inbound IP to `x-forwarded-for` (preserves any chain set by the upstream reverse proxy).
- **Strips** `set-cookie` from the upstream response — Google must not be able to set first-party cookies on our origin via the proxy.
- **Logs** every proxy hop as a structured JSON line — `proxy_ok`, `proxy_upstream_non_2xx`, `proxy_fetch_error`, `proxy_route_unmatched`. Tail the start.mjs output to debug "events aren't arriving" issues.

### Dev proxy (`vite.config.ts`)

Vite uses `URL.startsWith(key)` and iterates in declaration order. The keys are listed most-specific first:

1. `/_p/s.js` — exact path for gtag bootstrap
2. `/_p/flp/` — must precede `/_p/fl/` (the latter is its prefix)
3. `/_p/fl/`
4. `/_p/m/`

Trailing slashes on `/_p/fl/`, `/_p/flp/`, `/_p/m/` are load-bearing.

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

- **Adblock test:** With uBlock Origin enabled in Brave/Firefox, navigate the app + fire events from `/playground/observability`. Network tab should show only same-origin traffic to `/_p/s.js`, `/_p/m/g/collect`, `/_p/fl/*`, `/_p/flp/*`. Zero blocked rows for `google-analytics.com`, `googletagmanager.com`, or `firebaselogging*.googleapis.com`.
- **Server logs:** tail `pnpm start` output. Each beacon should produce a `{"msg":"proxy_ok",…}` line. `proxy_upstream_non_2xx` or `proxy_fetch_error` indicates the upstream rejected our request — check `status` and `err` fields.
- **First-party cookies:** `_ga` / `_ga_*` set on the app's own origin, not on `.google-analytics.com`.
- **DebugView:** Firebase Console → Analytics → DebugView shows the events landing within ~10 seconds.
- **Remote Config:** flip a flag in Firebase Console, hard-refresh, confirm the playground viewer table reflects the new value (and the demo `playground_demo_flag` badge flips).
- **Performance:** Firebase Console → Performance — page-load and HTTP/S traces appear within ~30 minutes.

## Debugging "events aren't arriving"

The proxy logs are the first stop. Each line is one JSON record:

| `msg` | Meaning |
|---|---|
| `proxy_ok` | Upstream returned 2xx. Path is working end-to-end. |
| `proxy_upstream_non_2xx` | Upstream returned 4xx/5xx. Check `status` — likely a malformed payload or upstream outage. |
| `proxy_fetch_error` | Couldn't reach upstream at all (DNS, TLS, network). Check `err`. |
| `proxy_route_unmatched` | Browser sent a `/_p/*` URL that doesn't match any `buildUpstream()` rule — likely a missed rewrite in the inline bootstrap. |
| `request_error` | Unhandled error inside the SSR handler or asset server. Stack included. |

If you see no `proxy_*` lines at all, the browser isn't reaching the server — check that the inline rewriter ran (View Source on the document, look for `OBSERVABILITY_INIT_SCRIPT`) and that the relevant network calls aren't blocked at a lower layer (DNS, system-level firewall).

## Pitfalls (don't regress)

- **Never** import `firebase/analytics`, `firebase/remote-config`, or `firebase/performance` at module top level — they touch `window`/`navigator`/`IndexedDB` and break SSR.
- The inline pre-bootstrap script + same-origin `<script src="/_p/s.js?id=…">` must run before `initializeAnalytics`, or the very first beacon escapes the proxy.
- The fetch/XHR/sendBeacon URL rewriter must be installed before any Firebase module loads — Performance constructs its endpoints once at init and caches them. Late-patching `fetch` won't help.
- Strip `cookie` and `host` in the prod proxy. Never forward auth cookies to Google.
- `send_page_view: false` is mandatory once the router emits its own `page_view`.
- StrictMode-safe singletons require **module-level** caches (`let analyticsPromise: Promise…`), not just `useRef`.
- Vite dev proxy declaration order: `/_p/s.js`, then `/_p/flp/`, then `/_p/fl/`, then `/_p/m/`. Trailing slashes matter.
- `firebase/performance` v0.7.x has no `isSupported()` — use try/catch in the lazy getter.
- Don't rename `/_p/*` paths to anything that contains `/gtag/`, `/analytics/`, `/collect`, `/track`, or other recognizable telemetry tokens — that's the whole reason they look the way they do.
