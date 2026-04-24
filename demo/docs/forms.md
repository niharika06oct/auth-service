# Forms

All forms use `@tanstack/react-form` with a Zod schema on `validators.onChange`. Never hand-roll `useState` + `onSubmit` for field state.

## Minimal shape

```ts
const form = useForm({
    defaultValues: { email: '', password: '' },
    validators: { onChange: schema },
    onSubmit: async ({ value }) => {
        await mutation.mutateAsync(value);
    },
});

<form onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); form.handleSubmit(); }}>
    <form.Field name="email">
        {(field) => (
            <Input
                value={field.state.value}
                onChange={(e) => field.handleChange(e.target.value)}
                aria-invalid={field.state.meta.errors.length > 0}
            />
        )}
    </form.Field>

    <form.Subscribe selector={(s) => [s.canSubmit, s.isSubmitting]}>
        {([canSubmit, isSubmitting]) => (
            <Button type="submit" disabled={!canSubmit || mutation.isPending}>
                {isSubmitting || mutation.isPending ? 'Saving…' : 'Save'}
            </Button>
        )}
    </form.Subscribe>
</form>
```

## Rules

- **Field state**: `field.state.value` to read, `field.handleChange()` to write. Errors at `field.state.meta.errors`.
- **Live values elsewhere**: `form.useStore((s) => s.values.X)` — don't duplicate state.
- **Submit gating**: `form.Subscribe` on `{ canSubmit, isSubmitting }` combined with `mutation.isPending`.
- **Never** call `authClient.*` directly inside `onSubmit`. Always go through a `useMutation` + `runAuthCall` hook (see [auth.md](./auth.md#error-handling)).
- **Error display**: handled in the mutation's `onError` via `toastAuthError`, not inside the form.

## Multi-step flows

One `useForm` **per step**, not a mega-form spanning steps. Step transition is plain `useState` in the component — reset/focus the next step's form when you advance.

Examples:

- [EmailPasswordForm.tsx](../src/components/auth/EmailPasswordForm.tsx) — mode-dependent schema via `schemaForMode(mode)` covering sign-in / sign-up / reset; verification-email panel is a separate step.
- [PhoneOtpForm.tsx](../src/components/auth/PhoneOtpForm.tsx) — two steps (phone entry → OTP entry). OTP input is 6 per-digit fields with paste/backspace handlers and a 60s resend countdown.

## Dynamic schemas

Return a different Zod schema based on mode — the form revalidates on change automatically:

```ts
function schemaForMode(mode: 'signin' | 'signup' | 'reset') {
    const base = { email: z.string().email() };
    if (mode === 'reset') return z.object(base);
    return z.object({
        ...base,
        password: z.string().refine(isPasswordValid, 'Password too weak'),
    });
}
```

## Composed form reference

A full composed-form example (inputs + select + checkbox + submit) lives in the playground at [routes/playground/forms.tsx](../src/routes/playground/forms.tsx). Use it as the template when building new forms — see [playground.md](./playground.md).
