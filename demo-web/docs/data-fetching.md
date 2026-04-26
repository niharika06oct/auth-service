# Data fetching

## Rules

- **Reads**: `useQuery`.
- **Writes**: `useMutation`.
- **Never** use `fetch` + `useEffect` + `setState` for server state.
- **Exception**: better-auth's own reactive hooks — `authClient.useSession`, `authClient.useListOrganizations`, etc. — stay as-is. They already manage their own cache.

## Client setup

[src/lib/query-client.ts](../src/lib/query-client.ts) sets conservative app-wide defaults:

```ts
queries:   { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 }
mutations: { retry: 0 }
```

Instantiated once in `__root.tsx` via `useState(() => createQueryClient())` and handed to `QueryClientProvider`.

## Query keys

Domain-namespaced tuples. Put the feature name first so invalidation can scope broadly.

```ts
useQuery({ queryKey: ['auth', 'sessions'], queryFn: ... });
useQuery({ queryKey: ['org', 'members', orgId], queryFn: ... });

// Invalidate all auth queries:
queryClient.invalidateQueries({ queryKey: ['auth'] });
```

## Where hooks live

Colocate hook wrappers under `src/features/<domain>/`. A hook typically:

1. Takes inputs.
2. Calls `useMutation` / `useQuery`.
3. Wraps any `authClient.*` call in `runAuthCall()`.
4. Returns handlers + `isPending` flags.

Example: [src/features/auth/use-session-actions.ts](../src/features/auth/use-session-actions.ts)

```ts
const signOutMutation = useMutation({
    mutationFn: () => runAuthCall(() => authClient.signOut()),
});

async function signOut() {
    try {
        await signOutMutation.mutateAsync();
        await router.invalidate();     // reload route data with no session
        router.navigate({ to: '/login' });
    } catch (err) {
        toastAuthError(err, 'Sign out failed');
    }
}
```

## Mutation → invalidation

There's no global cache sync — invalidate explicitly after a write:

```ts
const m = useMutation({
    mutationFn: (vars) => runAuthCall(() => authClient.organization.update(vars)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['org'] }),
    onError: (err) => toastAuthError(err, 'Update failed'),
});
```

## Error handling

Error toasts belong in `onError`, not in the component's try/catch around `mutateAsync`. See [auth.md](./auth.md#error-handling).

## Devtools

`ReactQueryDevtools` is mounted in `__root.tsx` under `import.meta.env.DEV`. Available in dev at bottom-left.
