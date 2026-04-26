# Fix: repeat navigations stay slow on high-latency networks

## Context

The user is in India; the auth backend is in EU. Round-trip latency is ~500ms. After visiting `/` and `/playground` once, repeat navigations between them aren't instant — every nav pays the full RTT. The expectation is that once a route's data is loaded, hopping between cached routes should be near-instant.

The bottleneck is a server function call in the **root route's `beforeLoad`** that fires on every navigation, even when the data hasn't changed.

---

## Background: how the relevant TanStack pieces fit together

Skim this if TanStack Router/Start internals aren't already familiar — the fix only makes sense once you see why the obvious "just set a staleTime" approach doesn't work here.

### Route lifecycle: `beforeLoad` vs `loader`

When TanStack Router navigates to a path, for **each match in the route tree** (root → leaf), it runs two phases in order:

1. **`beforeLoad`** — runs first. Designed for *gating and context-setup*. Common uses:
   - Throw `redirect(...)` to bounce unauthenticated users (this app does it in [src/routes/dashboard.tsx](../src/routes/dashboard.tsx), [profile.tsx](../src/routes/profile.tsx), [security.tsx](../src/routes/security.tsx)).
   - Return a `context` object that child routes can read via `({ context }) => ...` in their own `beforeLoad`/`loader`. Whatever it returns is merged into route context for descendants.
   - The root's `beforeLoad` returns `{ serverSession }`, so every protected child can read `context.serverSession` without re-fetching.

2. **`loader`** — runs after `beforeLoad` resolves. Designed for *data fetching*. The result is exposed to the component via `Route.useLoaderData()`.

Both are async. The router waits for **all** matches' `beforeLoad`s to resolve, **then** all matches' `loader`s, before swapping the UI. A slow `beforeLoad` on the root route therefore blocks every navigation in the app, regardless of which leaf you're going to.

### `defaultStaleTime` only applies to `loader`, not `beforeLoad`

This is the key surprise. TanStack Router has a `defaultStaleTime` option (and per-route `staleTime`) that lets the router skip re-running data fetches when cached results are "fresh enough." It's the obvious thing to reach for here.

**But it does not apply to `beforeLoad`.** Verified in router-core source:

- [load-matches.js:78–84](../node_modules/.pnpm/@tanstack+router-core@1.168.15/node_modules/@tanstack/router-core/dist/esm/load-matches.js) — `shouldSkipLoader` (which gates whether `beforeLoad` re-runs) only returns `true` for SSR-hydration cases. There is no time-based check.
- [load-matches.js:431](../node_modules/.pnpm/@tanstack+router-core@1.168.15/node_modules/@tanstack/router-core/dist/esm/load-matches.js) — the `staleAge` calculation (`route.options.staleTime ?? router.options.defaultStaleTime ?? 0`) is read inside the **loader** code path only.

So: `beforeLoad` re-runs on **every navigation**, period. If it does an HTTP call, you pay that RTT every time, no matter what `staleTime` you set on the router.

### `createServerFn` (TanStack Start)

`getSessionServerFn` is defined in [src/lib/server-session.ts](../src/lib/server-session.ts) using `createServerFn().handler(...)`. This is TanStack Start's RPC mechanism:

- **On the server (during SSR):** the handler runs in-process. No HTTP.
- **On the client (after hydration):** calling the function makes an HTTP POST to `/_serverFn/<id>`. The server then runs the handler.

The handler itself does *another* HTTP call out to `/api/auth/get-session`. So on the client, one call is **two HTTP hops**: browser → app server → auth service. Each hop pays RTT.

This server function has no built-in caching. It's a fresh `fetch` every time, and the handler explicitly uses `cache: 'no-store'`.

### Better-Auth client vs server

The app uses two parallel session-reading mechanisms that don't share state:
- **`authClient.useSession()`** — a Better-Auth React hook that maintains its own client-side cache and subscribes to auth-state changes. Used in components like [NavBar in __root.tsx:56](../src/routes/__root.tsx).
- **`getSessionServerFn`** — the server-function path, used in `beforeLoad` because hooks can't run there.

The hook's cache doesn't help anything called from `beforeLoad`. Better-Auth also exposes an imperative `authClient.getSession()`, but it does its own fetch and isn't cached the same way as the hook.

### How this app calls it today

[src/routes/__root.tsx:30–33](../src/routes/__root.tsx):

```ts
beforeLoad: async () => {
    const serverSession = await getSessionServerFn();
    return { serverSession };
},
```

Every nav → root `beforeLoad` runs → server-function RPC → ~500ms wait → only then do child `beforeLoad`s and loaders proceed → only then does the UI swap. That's the perf bug.

---

## Affected call sites

Several routes call `getSessionServerFn` directly. Most are redundant with the root's `beforeLoad` (since the root already populates `context.serverSession`):

| File | What it does | Fix |
|---|---|---|
| [src/routes/__root.tsx:31](../src/routes/__root.tsx) | Fetches every nav (the bottleneck) | Use cached wrapper |
| [src/routes/profile.tsx:25](../src/routes/profile.tsx) | **Always fetches**, ignores `context.serverSession` (real bug — double network call per `/profile` nav) | Switch to `({ context })` arg + cached fallback |
| [src/routes/dashboard.tsx:15,18](../src/routes/dashboard.tsx) | `context ?? fetch` fallback. The `??` fallback is dead in normal flow but still calls the uncached function. | Use cached wrapper for the fallback |
| [src/routes/security.tsx:38,41](../src/routes/security.tsx) | Same as dashboard | Same fix |
| [src/routes/login.tsx:19](../src/routes/login.tsx) | Same `context ?? fetch` | Same fix |

Auth-state mutations already call `router.invalidate()` in two places — we'll piggyback cache invalidation onto them:
- [src/features/auth/use-session-actions.ts:21](../src/features/auth/use-session-actions.ts) (sign-out)
- [src/routes/login.tsx:42](../src/routes/login.tsx) (after successful login)

---

## Fix

Add a small TTL cache (60s) around `getSessionServerFn` on the **client only**. SSR invocations pass straight through. Auth mutations clear the cache before invalidating the router.

### 1. [src/lib/server-session.ts](../src/lib/server-session.ts) — add cached wrapper

Append to the existing file (and export `SessionResponse` if not already):

```ts
const SESSION_CACHE_TTL_MS = 60_000;
let cachedSession: { value: SessionResponse; at: number } | null = null;

/**
 * Client-side TTL cache around `getSessionServerFn`. Server-side calls (SSR)
 * always pass through. Call `invalidateSessionCache()` after any auth state
 * change (sign-in, sign-out) so the next read sees fresh data.
 *
 * Why this exists: TanStack Router's `defaultStaleTime` only governs `loader`,
 * not `beforeLoad`. Our session is fetched in `beforeLoad` (so child routes
 * can gate on it via `context.serverSession`), so router-level staleTime
 * won't help. Caching the function itself is the smallest fix.
 */
export async function getSessionCached(): Promise<SessionResponse> {
    if (typeof window === 'undefined') return getSessionServerFn();
    if (cachedSession && Date.now() - cachedSession.at < SESSION_CACHE_TTL_MS) {
        return cachedSession.value;
    }
    const value = await getSessionServerFn();
    cachedSession = { value, at: Date.now() };
    return value;
}

export function invalidateSessionCache(): void {
    cachedSession = null;
}
```

### 2. Replace direct `getSessionServerFn` calls with `getSessionCached`

- [src/routes/__root.tsx:31](../src/routes/__root.tsx) — `await getSessionCached()`
- [src/routes/profile.tsx:25](../src/routes/profile.tsx) — switch to `({ context })` arg + `context.serverSession ?? (await getSessionCached())` to match the other protected routes
- [src/routes/dashboard.tsx:15,18](../src/routes/dashboard.tsx) — replace fallback fetch with `getSessionCached()`
- [src/routes/security.tsx:38,41](../src/routes/security.tsx) — same
- [src/routes/login.tsx:19](../src/routes/login.tsx) — same

### 3. Invalidate cache on auth state changes

- [src/features/auth/use-session-actions.ts:21](../src/features/auth/use-session-actions.ts) — call `invalidateSessionCache()` before `router.invalidate()` in `signOut`
- [src/routes/login.tsx:42](../src/routes/login.tsx) — call `invalidateSessionCache()` before `router.invalidate()` after successful login

### Why TTL of 60s

- Auth state changes (sign-in/out) explicitly invalidate, so the TTL isn't load-bearing for those events.
- 60s is the natural defense-in-depth window for everything else (server-side session expiry, force-logouts in another tab, etc.) — within a minute, the user sees fresh data.
- Repeat navs within 60s are instant. Beyond that, one nav pays the RTT and re-warms the cache for the next 60s.
- It's a single constant — easy to tune.

---

## Why not other approaches

### Set `defaultStaleTime` on the router

The "obvious" fix — and what most TanStack docs nudge you toward. Won't help here. As shown in the Background section, `defaultStaleTime` only gates the **loader** phase. Our session fetch is in `beforeLoad`, which has no time-based skipping (only SSR-hydration skipping). I verified this in [load-matches.js:78–84 and :431](../node_modules/.pnpm/@tanstack+router-core@1.168.15/node_modules/@tanstack/router-core/dist/esm/load-matches.js).

If we set `defaultStaleTime: 60_000` on the router, every nav would still pay the full RTT — the staleTime gate is never consulted for `beforeLoad`.

### Move the session fetch out of `beforeLoad` and into a `loader`

Then `staleTime` would work. But it breaks the auth-gate pattern this app relies on:

Protected routes' `beforeLoad` reads `context.serverSession` to decide whether to `throw redirect({ to: '/login' })`. That requires the *parent* (root) to populate `context.serverSession` in *its* `beforeLoad`, because TanStack runs all `beforeLoad`s before any `loader`s. If the root puts it in a loader, child `beforeLoad`s don't see it and the redirect logic breaks.

We could rewire every protected route to gate in `loader` instead, but that's a bigger refactor and changes the timing of the redirect: loader runs after `beforeLoad`, so a flash of layout could appear before the redirect kicks in. The current `beforeLoad` redirect is strictly better UX.

### Use the React Query `QueryClient` cache instead of a module-level cache

`QueryClient` is the right primitive in principle (TTLs, invalidation, devtools support) — but it's awkward here. The `QueryClient` is created **inside `RootComponent` via `useState`** ([src/routes/__root.tsx:139](../src/routes/__root.tsx)) — it's not a module singleton, so it isn't reachable from `beforeLoad` (which runs outside of any component tree).

To use it from `beforeLoad`, we'd have to either (a) hoist `QueryClient` to module scope and pass it through the router context, or (b) attach it to the router via `createRouter({ context: { queryClient } })`. Both are valid TanStack Start patterns but each is a meaningfully larger refactor than a 60s closure cache for a single function.

### Reuse Better-Auth's `authClient.useSession()` cache

`useSession()` is a React hook — it can't be called from `beforeLoad` (which is plain async, not a component). The imperative equivalent (`authClient.getSession()`) does its own fetch and isn't cached the same way.

We *could* read from Better-Auth's internal store directly, but that couples us to internal API surface and risks breakage on upgrade.

### Just kill the root `beforeLoad` and let each route fetch its own session

Flips the problem: every protected route would fetch its own session, and you'd have multiple parallel fetches on first nav (one per route in the tree, since each child route's `beforeLoad` would now need to fetch). Doesn't fix repeat-nav cost either — same `beforeLoad` re-run problem, just spread across routes.

### `Cache-Control` / HTTP caching on `/api/auth/get-session`

Won't help — the inner fetch in `getSessionServerFn` explicitly sets `cache: 'no-store'`, and even if it didn't, you'd still pay the RPC hop (`browser → app server → auth service`). Browsers also won't aggressively cache responses that depend on a `Cookie` header.

---

## Verification

1. Run dev server (`pnpm dev`). Open Network tab in DevTools, filter for `_serverFn`. Throttle to "Slow 3G" or test against the actual EU deployment.
2. Log in. Navigate `/dashboard` → `/profile`. Confirm the first nav triggers a `_serverFn` call.
3. Within 60s, navigate `/dashboard` → `/profile` → `/dashboard` → `/profile`. Confirm: only the **first** visit to each route triggers a `_serverFn` call. Subsequent navs are instant — no network activity.
4. Sign out → confirm the next nav re-fetches (cache cleared).
5. Sign back in → confirm same.
6. Wait 61s without navigating, then navigate. Confirm cache expired and a fresh fetch fires.
7. Hard-reload the page → cache is empty (module state resets), first nav fetches, subsequent are instant.

---

## Files

- **Modify:** [src/lib/server-session.ts](../src/lib/server-session.ts) — add `getSessionCached`, `invalidateSessionCache`, export `SessionResponse`
- **Modify:** [src/routes/__root.tsx](../src/routes/__root.tsx) — call `getSessionCached`
- **Modify:** [src/routes/profile.tsx](../src/routes/profile.tsx) — use context + cached fallback
- **Modify:** [src/routes/dashboard.tsx](../src/routes/dashboard.tsx) — cached fallback
- **Modify:** [src/routes/security.tsx](../src/routes/security.tsx) — cached fallback
- **Modify:** [src/routes/login.tsx](../src/routes/login.tsx) — cached fallback + invalidate on success
- **Modify:** [src/features/auth/use-session-actions.ts](../src/features/auth/use-session-actions.ts) — invalidate on sign-out