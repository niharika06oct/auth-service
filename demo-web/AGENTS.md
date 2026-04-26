# Agent Instructions

Conventions at a glance are below. See [`docs/`](./docs/README.md) for full explanations, rationale, and examples.

## Playground is the source of UI truth

Before building any UI, look in `/playground` (`src/routes/playground/`) for the component or pattern you need. Reuse from there — don't hand-roll a primitive in a route or feature file.

If the playground doesn't have what you need, **stop and ask the user** whether to add it to the playground first. Once approved, add the demo to the appropriate playground page (see [`docs/playground.md`](./docs/playground.md)) — then consume the primitive/pattern from the real app.

## Documentation

When you change behavior covered by a doc in `demo/docs/` (auth flows, theming, motion variants, data fetching conventions, form patterns, playground contents, architecture), update the matching doc in the same PR. If a new concern emerges that doesn't fit an existing doc, add a new file to `demo/docs/` and link it from [`demo/docs/README.md`](./docs/README.md).

## Theming & Motion

**Color:** Use semantic Tailwind tokens (`bg-primary`, `text-muted-foreground`, `bg-card`, etc.). Never raw palette classes (`bg-blue-500`) for themeable UI. Exceptions: brand/illustration accents and conventional semantic colors (e.g. password-strength bars). Use `useTheme()` from `src/lib/theme-provider.tsx` to read/change the active theme. New themes: add an entry to `THEMES` in `src/lib/themes.ts` + a CSS block in `src/styles/globals.css`.

**Motion:** Never set inline `initial`, `animate`, `exit`, or `transition` on `motion.*` components. All values come from `useMotion()` (`src/lib/motion-provider.tsx`). Spread the matching named variant:
- `{...variants.pageEnter}` — route transitions (`AnimatedOutlet`)
- `{...variants.fadeInUp}` — cards / hero sections
- `{...variants.fadeIn}` — opacity-only reveals
- `{...variants.tabSwitch}` — tab/panel switches inside `AnimatePresence`
- `{...variants.listItem(i)}` — staggered list rows

## Data Fetching

- `useQuery` for reads, `useMutation` for writes (`@tanstack/react-query`). Never `fetch` / `useEffect` + `setState` for server state.
- Exception: better-auth reactive hooks (`authClient.useSession`, `authClient.useListOrganizations`) stay as-is.
- Colocate hook wrappers under `src/features/<domain>/`. Unwrap `{ data, error }` via `runAuthCall()` from `src/features/auth/auth-mutation.ts`. Use `toastAuthError(err, title)` in `onError` — never catch-and-toast inside components.
- Query keys: domain-namespaced tuples (e.g. `['auth', 'sessions']`). Invalidate with `queryClient.invalidateQueries` after mutations.

## Forms

- All forms: `@tanstack/react-form` + Zod schema on `validators.onChange`. Never hand-roll `useState` + `onSubmit` for field state.
- One `useForm` per step; multi-step flows get one form per step, not a mega-form.
- Submit: call `mutation.mutateAsync(value)`. Never call `authClient.*` directly in `onSubmit`.
- Live values: `form.useStore((s) => s.values.X)`. Errors: `field.state.meta.errors`. Submit button: `form.Subscribe` on `{ canSubmit, isSubmitting }` combined with mutation `isPending`.

## Validation

Run `npm run typecheck` after all substantive changes.
