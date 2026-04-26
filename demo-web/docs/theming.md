# Theming

Theming is built on CSS custom properties + Tailwind v4's `@theme` mapping. A `ThemeProvider` swaps a class on `<html>` to activate a theme.

## Semantic token discipline

Use semantic Tailwind classes for any themeable surface:

```
bg-background, bg-card, bg-primary, bg-muted, bg-destructive,
text-foreground, text-muted-foreground, text-primary, ...
border-border, ring-ring, ...
```

Never use raw palette classes (`bg-blue-500`, `text-red-600`, …) for themeable UI. **Exceptions**:

- Brand / illustration accents that must stay constant across themes.
- Conventional semantic colors (password-strength bars, syntax highlighting).

## Token source

Tokens live in [src/styles/globals.css](../src/styles/globals.css). Each theme is a CSS block overriding custom properties:

```css
:root {
    --background: oklch(...);
    --foreground: oklch(...);
    --primary: oklch(...);
    /* ...every token... */
}

.dark {
    --background: oklch(...);
    /* overrides */
}
```

Tailwind v4's `@theme` block maps each property to a utility class (e.g. `--color-background` → `bg-background`).

## Theme registry

[src/lib/themes.ts](../src/lib/themes.ts) is the single source of truth:

```ts
export type ThemeId = 'light' | 'dark';

export const THEMES: Record<ThemeId, ThemeDef> = {
    light: { id: 'light', label: 'Light', className: '', mode: 'light' },
    dark:  { id: 'dark',  label: 'Dark',  className: 'dark', mode: 'dark' },
};
```

- Light uses an empty className (default tokens in `:root`).
- `ALL_THEME_CLASS_NAMES` is derived — the provider uses it to safely swap classes.
- `DEFAULT_THEME_ID = 'light'`.

## Provider

[src/lib/theme-provider.tsx](../src/lib/theme-provider.tsx):

- Persists choice in `localStorage` (`theme`).
- Falls back to `window.matchMedia('prefers-color-scheme: dark')`.
- `useTheme()` returns `{ themeId, resolvedMode, setTheme, availableThemes }`.

## Theme switcher

[src/components/theme-switcher.tsx](../src/components/theme-switcher.tsx) renders `Object.values(availableThemes)` — you typically **don't** need to edit it when adding a new theme.

## FOUC prevention

`THEME_INIT_SCRIPT` in [src/routes/__root.tsx](../src/routes/__root.tsx) runs synchronously before React mounts, reading `localStorage` and applying the correct class. **Update this script whenever the registry changes** (including the class-name mapping for new themes).

## Adding a new theme

1. **Extend** `ThemeId` in [src/lib/themes.ts](../src/lib/themes.ts):
   ```ts
   export type ThemeId = 'light' | 'dark' | 'highcontrast';
   ```

2. **Register** it in `THEMES`:
   ```ts
   highcontrast: {
       id: 'highcontrast',
       label: 'High Contrast',
       className: 'theme-highcontrast',
       mode: 'light',
   },
   ```

3. **Add a CSS block** in [src/styles/globals.css](../src/styles/globals.css) overriding every token defined in `:root`.

4. **Update** `THEME_INIT_SCRIPT` in `__root.tsx` if your class-name convention doesn't match the existing `theme-<id>` pattern.

5. The switcher picks it up automatically via `availableThemes`.
