# Agent Instructions

## Theming & Motion

Always use the centralized theme and animation preset systems — never define inline styles or hardcode values that belong to these registries.

### Color / Theme

- All colors must use semantic Tailwind tokens (`bg-primary`, `text-muted-foreground`, `bg-card`, etc.) that resolve through CSS custom properties in `globals.css`.
- **Never** use raw palette classes (e.g. `bg-blue-500`, `text-gray-900`) for anything that should respond to theme switching. Exceptions: intentional brand/illustration accents (e.g. auth-method icons) and conventional semantic colors (e.g. password-strength bars).
- Use the `useTheme()` hook from `src/lib/theme-provider.tsx` whenever a component needs to read or change the active theme.
- To add a new theme: append one entry to `THEMES` in `src/lib/themes.ts` + one CSS block in `src/styles/globals.css`. No other files should need touching.

### Motion / Animation

- **Never** define inline `initial`, `animate`, `exit`, or `transition` props on `motion.*` components. All motion values must come from `useMotion()` (`src/lib/motion-provider.tsx`).
- Spread the named variant that matches the element's role:
  - `{...variants.pageEnter}` — route-level transitions (`AnimatedOutlet`)
  - `{...variants.fadeInUp}` — hero sections, cards appearing
  - `{...variants.fadeIn}` — opacity-only reveals
  - `{...variants.tabSwitch}` — tab/panel switches inside `AnimatePresence`
  - `{...variants.listItem(i)}` — staggered list rows
- The `none` preset produces empty variant objects, so spreading it is always safe and respects `prefers-reduced-motion`.
