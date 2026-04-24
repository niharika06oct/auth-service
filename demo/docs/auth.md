# Auth

Auth is built on better-auth. The client lives at [src/lib/auth-client.ts](../src/lib/auth-client.ts) with three plugins:

- `phoneNumberClient` — SMS OTP (+91 only, 10-digit Indian numbers).
- `twoFactorClient` — TOTP 2FA with backup codes.
- `organizationClient` — org/membership APIs.

Email/password and Google OAuth are built into better-auth core (no extra plugin). Google OAuth credentials are **per-tenant** — each org registers its own client ID/secret via the auth-service internal API (see `demo/README.md`).

## Sessions

Two sources of truth — pick based on context.

### Server (first paint)

`getSessionServerFn()` in [src/lib/server-session.ts](../src/lib/server-session.ts) is a TanStack Start server function called from `__root.tsx` `beforeLoad`. It forwards cookies + host headers to `/api/auth/get-session` so the initial HTML reflects the correct session state.

### Client (reactive)

```ts
const { data: session, isPending } = authClient.useSession();
```

Nav / layout components typically merge both — server session for instant paint, client session takes over after hydration:

```ts
const session = liveSession ?? (serverSession as unknown as Session);
```

## Protected routes

Pattern used by `/dashboard`, `/profile`, `/security`:

```ts
export const Route = createFileRoute('/profile')({
    beforeLoad: async () => {
        const session = await getSessionServerFn();
        if (!session) throw redirect({ to: '/login' });
        return { session };
    },
});
```

## Error handling

Every call to `authClient.*` must be wrapped in `runAuthCall` from [src/features/auth/auth-mutation.ts](../src/features/auth/auth-mutation.ts).

```ts
// ✓ correct
const signInMutation = useMutation({
    mutationFn: (vars: { email: string; password: string }) =>
        runAuthCall(() => authClient.signIn.email(vars)),
    onError: (err) => toastAuthError(err, 'Sign in failed'),
});
await signInMutation.mutateAsync({ email, password });

// ✗ wrong — never call authClient.* directly in onSubmit or catch-and-toast inline
```

`runAuthCall` extracts better-auth's `{ data, error }` envelope and throws `AuthActionError` (with `.code`) on error. This gives you:

- `isAuthErrorCode(err, 'EMAIL_NOT_VERIFIED')` for code-specific branching.
- `toastAuthError(err, title)` for uniform error toasts — always in `onError`, never in the submit handler.

Known error codes (used in the app today):

- `EMAIL_NOT_VERIFIED` — block sign-in, render verify-email UI.
- `INVALID_EMAIL_OR_PASSWORD` — used for auto-signup fallback on sign-in.

## Flow hooks

One hook per flow under [src/features/auth/](../src/features/auth/). Each wraps `authClient.*` in `useMutation` + `runAuthCall` and returns ready-to-use handlers.

| Hook | Responsibilities |
|---|---|
| [`use-email-password-flow.ts`](../src/features/auth/use-email-password-flow.ts) | Sign in/up, forgot password, resend verification, auto-signup on unknown email |
| [`use-phone-otp-flow.ts`](../src/features/auth/use-phone-otp-flow.ts) | Send OTP (two-step), verify, 60s resend countdown |
| [`use-two-factor-flow.ts`](../src/features/auth/use-two-factor-flow.ts) | Login-time 2FA verification + enable/verify/disable in profile |
| [`use-session-actions.ts`](../src/features/auth/use-session-actions.ts) | `signOut`, `revokeOtherSessions` (invalidate router + redirect) |

## Constants

[src/features/auth/constants.ts](../src/features/auth/constants.ts) holds password rules (`PASSWORD_MIN_LENGTH = 12`, complexity checks, `isPasswordValid`) and `LOGIN_TAB_DEFINITIONS` driving the tab bar on `/login`.

## Login page

[src/routes/login.tsx](../src/routes/login.tsx) wires each method into an `AnimatePresence`-animated tab bar. Tab content uses `TabsContent forceMount` + conditional `hidden` so motion can animate exits — see [motion.md](./motion.md).
