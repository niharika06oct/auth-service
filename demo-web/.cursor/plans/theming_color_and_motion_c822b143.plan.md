---
name: Theming color and motion
overview: Introduce a centralized theming system with (a) an extensible color-theme registry built on CSS custom properties + a `.theme-*` class on `<html>`, and (b) a motion-preset registry (Standard / Subtle / Playful / None) wired into every `motion` component via a provider-backed hook.
todos:
  - id: color_tokens_registry
    content: Create src/lib/themes.ts with ThemeId union + THEMES registry (light, dark to start)
    status: completed
  - id: theme_provider
    content: Create src/lib/theme-provider.tsx with ThemeProvider, useTheme hook, localStorage persistence, and class swapping on <html>
    status: completed
  - id: motion_presets
    content: Create src/lib/motion-presets.ts with MOTION_PRESETS (standard, subtle, playful, none) and named variants (pageEnter, fadeInUp, fadeIn, tabSwitch, listItem)
    status: completed
  - id: motion_provider
    content: Create src/lib/motion-provider.tsx with MotionProvider, useMotion hook, localStorage persistence, and prefers-reduced-motion default
    status: completed
  - id: fouc_script
    content: Add inline FOUC-prevention script to <head> in RootDocument in src/routes/__root.tsx
    status: completed
  - id: wire_providers
    content: Mount ThemeProvider + MotionProvider in src/routes/__root.tsx; pass resolved mode to Sonner Toaster
    status: completed
  - id: dropdown_primitive
    content: Add src/components/ui/dropdown-menu.tsx shadcn primitive (Radix-based) if not present
    status: completed
  - id: switcher_ui
    content: Create src/components/theme-switcher.tsx (Settings icon dropdown with Theme + Motion submenus) and mount it in NavBar
    status: completed
  - id: refactor_motion_root
    content: Refactor AnimatedOutlet in src/routes/__root.tsx to use useMotion().pageEnter
    status: completed
  - id: refactor_motion_routes
    content: Refactor inline motion props in src/routes/index.tsx, dashboard.tsx, login.tsx, profile.tsx to use useMotion() variants
    status: completed
  - id: refactor_motion_auth_components
    content: Refactor inline motion props in src/components/auth/*.tsx to use useMotion() variants
    status: completed
  - id: typecheck
    content: Run npm run typecheck and fix any type errors
    status: completed
isProject: false
---

## 1. Color themes — extensible registry

### 1a. Tokens live only in `globals.css`

Keep the existing `:root` + `.dark` blocks in [src/styles/globals.css](src/styles/globals.css) as-is (they already define the full shadcn token set and the `@theme inline` mapping to Tailwind utilities). New themes are added by appending a single block:

```css
.theme-dim {
    --background: 224 71% 8%;
    --foreground: 213 31% 91%;
    /* ...override any subset of tokens; unset ones inherit from :root */
}
```

Rule: no component may use raw palette classes (e.g. `bg-blue-500`). All colors go through semantic tokens (`bg-primary`, `text-muted-foreground`, etc.).

### 1b. Theme registry — one file to add a theme

Create `src/lib/themes.ts`:

```ts
export type ThemeId = 'light' | 'dark'; // extend this union to add themes
export type ThemeMode = 'light' | 'dark'; // used for Sonner + color-scheme

export const THEMES: Record<ThemeId, {
    id: ThemeId;
    label: string;
    className: string; // '' for light (root), 'dark' for dark, 'theme-xxx' for variants
    mode: ThemeMode;
}> = {
    light: { id: 'light', label: 'Light',  className: '',     mode: 'light' },
    dark:  { id: 'dark',  label: 'Dark',   className: 'dark', mode: 'dark'  },
};
```

Adding a new theme later = add one entry here + one CSS block in `globals.css`. That is the only touchpoint.

### 1c. `ThemeProvider` + `useTheme` hook

Create `src/lib/theme-provider.tsx` exposing a React context that:

- Reads `localStorage.getItem('theme')` (fallback: `prefers-color-scheme`)
- On change, removes all registered `className` values from `<html>` and adds the new one
- Persists to localStorage; exposes `{ themeId, setTheme, availableThemes }`

### 1d. FOUC prevention

In `RootDocument` in [src/routes/__root.tsx](src/routes/__root.tsx), add an inline script to `<head>` that runs synchronously before paint:

```tsx
<script dangerouslySetInnerHTML={{ __html: `
    (function() {
        try {
            var t = localStorage.getItem('theme');
            if (!t) t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            if (t && t !== 'light') document.documentElement.classList.add(t === 'dark' ? 'dark' : 'theme-' + t);
        } catch (e) {}
    })();
`}} />
```

### 1e. Wire up Sonner

`<Toaster>` in [src/routes/__root.tsx](src/routes/__root.tsx) must receive `theme={resolvedMode}` so toast colors match.

## 2. Motion theme — preset registry + provider

### 2a. Preset definitions

Create `src/lib/motion-presets.ts`:

```ts
export type MotionPresetId = 'standard' | 'subtle' | 'playful' | 'none';

type Variant = { initial: object; animate: object; exit?: object; transition: object };

// Named motions used across the app; each preset supplies its own implementation
type MotionVariants = {
    pageEnter: Variant;   // route transition (__root AnimatedOutlet)
    fadeInUp: Variant;    // hero / cards appearing (index, dashboard)
    fadeIn: Variant;      // opacity-only reveals
    tabSwitch: Variant;   // login tabs (AnimatePresence)
    listItem: (i: number) => Variant; // staggered list rows (dashboard)
};

export const MOTION_PRESETS: Record<MotionPresetId, { label: string; variants: MotionVariants }> = {
    standard: { label: 'Standard', variants: { /* current behavior: fade + 8px slide, 0.2s easeInOut */ } },
    subtle:   { label: 'Subtle',   variants: { /* fade only, 0.15s linear */ } },
    playful:  { label: 'Playful',  variants: { /* larger offsets, type: 'spring', bounce */ } },
    none:     { label: 'None',     variants: { /* all empty objects — instant */ } },
};
```

The `none` preset returns empty variants so `motion.div` renders with no animation (important for accessibility / `prefers-reduced-motion`).

### 2b. `MotionProvider` + `useMotion` hook

Create `src/lib/motion-provider.tsx` — same pattern as `ThemeProvider`. Persisted key: `motion-preset`. Auto-defaults to `'none'` when `matchMedia('(prefers-reduced-motion: reduce)').matches`.

Exposes: `const { variants, presetId, setPreset } = useMotion();` and consumers use `<motion.div {...variants.fadeInUp} />`.

### 2c. Refactor existing motion usages

Replace inline `initial`/`animate`/`transition` props in these files with spread variants from `useMotion()`:

- [src/routes/__root.tsx](src/routes/__root.tsx) — `AnimatedOutlet` → `pageEnter`
- [src/routes/index.tsx](src/routes/index.tsx) — hero + cards → `fadeInUp` / `fadeIn`
- [src/routes/dashboard.tsx](src/routes/dashboard.tsx) — header + session rows → `fadeInUp` + `listItem(i)`
- [src/routes/login.tsx](src/routes/login.tsx) — tab content → `tabSwitch`
- [src/routes/profile.tsx](src/routes/profile.tsx)
- [src/components/auth/EmailPasswordForm.tsx](src/components/auth/EmailPasswordForm.tsx), [PhoneOtpForm.tsx](src/components/auth/PhoneOtpForm.tsx), [TwoFactorForm.tsx](src/components/auth/TwoFactorForm.tsx), [GoogleOAuthButton.tsx](src/components/auth/GoogleOAuthButton.tsx)

Rule going forward: no component defines inline motion constants — all come from `useMotion()`.

## 3. Switcher UI

Add a settings dropdown in the `NavBar` of [src/routes/__root.tsx](src/routes/__root.tsx) (using existing Radix `@radix-ui/react-dropdown-menu`):

- Submenu: "Theme" (lists `availableThemes`)
- Submenu: "Motion" (lists all `MOTION_PRESETS`)
- Icon button trigger (`Settings` or `Palette` from lucide-react)

## 4. Cleanup of stray palette usage

Audit and replace raw-palette classes with semantic tokens where they should theme (keep them only if they are intentionally brand/illustration accents):

- [src/features/auth/constants.ts](src/features/auth/constants.ts) `LANDING_AUTH_METHODS` — `text-blue-500 / bg-blue-50 / dark:bg-blue-950` (decision per the prior thread: leave as brand accents, since they represent distinct auth methods)
- [src/components/auth/EmailPasswordForm.tsx](src/components/auth/EmailPasswordForm.tsx) password-strength bars — `bg-yellow-500 / bg-blue-500 / bg-green-500` (keep; semantic strength colors are conventional)

No changes required here; documenting the decision in-plan so the audit is explicit.

## 5. Architecture overview

```mermaid
flowchart TD
    html["HTML element (class applied)"] --> cssVars[":root / .dark / .theme-* blocks in globals.css"]
    cssVars --> tailwindTheme["@theme inline (exposes bg-primary etc.)"]
    tailwindTheme --> components["UI components (shadcn primitives)"]

    ThemeProvider --> html
    LocalStorage1["localStorage: 'theme'"] --> ThemeProvider
    FOUCScript["inline script in head"] --> html

    MotionProvider --> useMotion["useMotion() hook"]
    useMotion --> motionComponents["motion.* components across routes"]
    LocalStorage2["localStorage: 'motion-preset'"] --> MotionProvider
    ReducedMotion["prefers-reduced-motion media query"] --> MotionProvider

    Switcher["NavBar settings dropdown"] --> ThemeProvider
    Switcher --> MotionProvider
```

## 6. Files created / modified

**New files**
- `src/lib/themes.ts`
- `src/lib/theme-provider.tsx`
- `src/lib/motion-presets.ts`
- `src/lib/motion-provider.tsx`
- `src/components/theme-switcher.tsx` (dropdown UI)
- `src/components/ui/dropdown-menu.tsx` (shadcn primitive — not yet present, needed for switcher)

**Modified**
- [src/styles/globals.css](src/styles/globals.css) — no token changes now; file stays the sole palette source
- [src/routes/__root.tsx](src/routes/__root.tsx) — add providers, FOUC script, `Toaster theme`, mount switcher, refactor `AnimatedOutlet`
- [src/routes/index.tsx](src/routes/index.tsx), [dashboard.tsx](src/routes/dashboard.tsx), [login.tsx](src/routes/login.tsx), [profile.tsx](src/routes/profile.tsx) — refactor motion usage
- [src/components/auth/*.tsx](src/components/auth) — refactor motion usage

## 7. Out of scope (for this PR)

- Per-tenant or server-driven theme overrides
- Typography themes
- Additional color theme variants beyond light + dark (architecture supports them; adding is a follow-up of ~10 lines each)