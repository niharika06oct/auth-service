# Architecture

A React 19 SPA that showcases the CB Auth Service. It's a thin front-end over better-auth, with the Vite dev server proxying `/api/auth/*` to the real auth service so the browser treats everything as same-origin (exactly how a production reverse proxy behaves).

## Stack

| Concern | Choice |
|---|---|
| Framework | React 19 |
| Router | TanStack Router (file routes, `tanstack/react-start` Vite plugin) |
| Build | Vite 8 |
| Styling | Tailwind v4 + shadcn/Radix primitives |
| Animation | `motion/react` (Framer Motion) via a preset system |
| Data | TanStack Query 5 |
| Forms | TanStack Form + Zod |
| Auth SDK | `better-auth/react` + `phoneNumber`, `twoFactor`, `organization` plugins |
| Toasts | `sonner` |

## Directory map

```
demo/src/
├── lib/                       # Framework adapters and cross-cutting helpers
│   ├── auth-client.ts         # better-auth client + plugins
│   ├── server-session.ts      # Server-side session fetch (used in beforeLoad)
│   ├── query-client.ts        # QueryClient factory with app-wide defaults
│   ├── theme-provider.tsx     # Theme context + useTheme()
│   ├── themes.ts              # Theme registry
│   ├── motion-provider.tsx    # Motion context + useMotion()
│   ├── motion-presets.ts      # Named variants per preset (standard/subtle/playful/none)
│   └── utils.ts               # cn() helper
├── components/
│   ├── ui/                    # shadcn primitives (button, input, card, ...)
│   ├── auth/                  # Feature-specific composed forms (email, phone, 2fa, google)
│   └── theme-switcher.tsx
├── features/auth/             # Hook wrappers over authClient.* (one file per flow)
├── routes/                    # TanStack Router file routes
│   ├── __root.tsx             # Root layout + provider tree + animated outlet
│   ├── index.tsx              # Public landing
│   ├── login.tsx              # Auth hub (tabs per method)
│   ├── dashboard.tsx          # Protected — session/org info
│   ├── profile.tsx            # Protected — 2FA + name edit
│   ├── security.tsx           # Protected — session management
│   ├── playground.tsx         # Design-system layout (sidebar + outlet)
│   └── playground/            # Catalog pages (see playground.md)
└── styles/globals.css         # Tailwind v4 + theme CSS custom properties
```

## Provider tree

Set up in [src/routes/__root.tsx](../src/routes/__root.tsx):

```
RootDocument
└── QueryClientProvider
    └── ThemeProvider
        └── MotionProvider
            ├── NavBar
            ├── <main>AnimatedOutlet</main>
            └── ThemedToaster
```

`AnimatedOutlet` wraps `<Outlet />` in a `motion.div` keyed by the **leaf match's pathname** (`state.matches[last].pathname`), spreading `variants.pageEnter` so every route transition animates. Avoid `state.location.pathname` (flips eagerly on click before loaders resolve, replays the *outgoing* route's animations) and `state.resolvedLocation.pathname` (set in a post-commit `useLayoutEffect` by `Transitioner`, replays the *incoming* route's animations). The leaf match's pathname updates in the same batch as the Outlet's content swap, so wrapper remount and content swap render together.

`RootComponent` also calls `useObservabilityBootstrap()` — a single hydration effect that initializes Firebase Analytics, subscribes the router for SPA `page_view` events, and kicks off Remote Config + Performance in the background. See [observability.md](./observability.md).

## Routing

- File-based via TanStack Router. `routeTree.gen.ts` is generated.
- Root route `beforeLoad` fetches the server session (`getSessionServerFn`) and exposes it via loader data so the first paint has nav state.
- Protected routes (`dashboard`, `profile`, `security`) `throw redirect({ to: '/login' })` from `beforeLoad` when no session is present.

## FOUC prevention

A synchronous inline script (`THEME_INIT_SCRIPT` in `__root.tsx`) runs before first paint. It reads the stored theme from `localStorage` (or `prefers-color-scheme`) and applies the matching class to `<html>` before React mounts. **Update it whenever the `THEMES` registry grows.**

## Dev server + env

See [vite.config.ts](../vite.config.ts).

- Port: `3001`.
- Proxy:
  - `/api/auth/*` → `VITE_AUTH_URL` (default `http://localhost:4000`), with `X-Forwarded-Host: localhost:3001` injected to simulate the production reverse proxy's tenant-detection behavior.
- Env vars:
  - `VITE_AUTH_URL` — auth-service base URL.
  - `VITE_GOOGLE_ENABLED` — show/hide the Google OAuth button.
  - `VITE_FIREBASE_*` — Firebase web-app config (defaults baked in for the demo project). See [observability.md](./observability.md).

## TanStack Query defaults

From [src/lib/query-client.ts](../src/lib/query-client.ts):

- `staleTime: 60_000` — 60s before refetch.
- `refetchOnWindowFocus: false`.
- Queries retry once; mutations don't retry.
