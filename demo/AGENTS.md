# Agent Instructions

## Theming & Motion

Always use the centralized theme and animation preset systems — never define inline styles or hardcode values that belong to these registries.

### Color / Theme

- All colors must use semantic Tailwind tokens (`bg-primary`, `text-muted-foreground`, `bg-card`, etc.) that resolve through CSS custom properties in `globals.css`.
- **Never** use raw palette classes (e.g. `bg-blue-500`, `text-gray-900`) for anything that should respond to theme switching. Exceptions: intentional brand/illustration accents (e.g. auth-method icons) and conventional semantic colors (e.g. password-strength bars).
- Use the `useTheme()` hook from `src/lib/theme-provider.tsx` whenever a component needs to read or change the active theme.
- To add a new theme: append one entry to `THEMES` in `src/lib/themes.ts` + one CSS block in `src/styles/globals.css`. No other files should need touching.

### Motion / Animation

- **Never** define inline `initial`, `animate`, `exit`, or `transition` props on `motion.`* components. All motion values must come from `useMotion()` (`src/lib/motion-provider.tsx`).
- Spread the named variant that matches the element's role:
  - `{...variants.pageEnter}` — route-level transitions (`AnimatedOutlet`)
  - `{...variants.fadeInUp}` — hero sections, cards appearing
  - `{...variants.fadeIn}` — opacity-only reveals
  - `{...variants.tabSwitch}` — tab/panel switches inside `AnimatePresence`
  - `{...variants.listItem(i)}` — staggered list rows
- The `none` preset produces empty variant objects, so spreading it is always safe and respects `prefers-reduced-motion`.

## Data Fetching

- All imperative calls that read or mutate server state use `@tanstack/react-query` — `useQuery` for reads, `useMutation` for writes. Never `fetch` / `useEffect` + `setState` for data.
- Exceptions: better-auth's reactive hooks (`authClient.useSession`, `authClient.useListOrganizations`) stay as-is — they manage their own cache via nanostores.
- Colocate hook wrappers under `src/features/<domain>/`. One `useMutation` per `authClient` action; callers read `mutate` / `mutateAsync` / `isPending`.
- Unwrap better-auth's `{ data, error }` envelope through `runAuthCall()` from `src/features/auth/auth-mutation.ts` so mutations throw on error and TanStack Query's error path fires. Use `toastAuthError(err, title)` in `onError` for uniform toasts — don't catch-and-toast inside components.
- Query keys are tuples namespaced by domain, e.g. `['auth', 'sessions']`. Invalidate with `queryClient.invalidateQueries({ queryKey: [...] })` after a mutation that changes that data.

## Forms

- All forms use `@tanstack/react-form` with a Zod schema passed as `validators.onChange`. Never hand-roll `useState` + `onSubmit` for field state.
- One `useForm` per logical form. Multi-step flows (phone → OTP, enable-2FA → verify) use one `useForm` per step, not a single mega-form.
- Submit handlers call `mutation.mutateAsync(value)` from the matching TanStack Query mutation — never call `authClient.*` directly inside `onSubmit`.
- Read live values with `form.useStore((s) => s.values.X)` (e.g. password-strength meter). Read errors from `field.state.meta.errors`.
- Gate the submit button with `form.Subscribe` selecting `{ canSubmit, isSubmitting }`; combine with the mutation's `isPending` for the spinner.