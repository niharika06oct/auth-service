# Documentation Index — demo-android

Eight focused guides covering the conventions, wiring, and patterns that make `demo-android` what it is. Each is the source of truth for its area; if behavior changes, the matching doc must change with it (per [AGENTS.md](../AGENTS.md)).

## Guides

- [architecture.md](architecture.md) — Stack, package layout, single-Activity / Navigation Compose, the provider tree, build configuration.
- [auth.md](auth.md) — Endpoints we call, the Bearer-token model, `runAuthCall`, error codes, both Google Sign-In paths (Credential Manager + Custom Tabs), 2FA roadmap.
- [networking.md](networking.md) — The Repository → ViewModel → `UiState` pattern that replaces TanStack Query; rules for reads vs writes; cache invalidation analogues.
- [forms.md](forms.md) — `FormState<T>` + `Validator` combinators (the TanStack Form + Zod equivalent); multi-step form rule.
- [theming.md](theming.md) — Material 3 `ColorScheme` semantic roles, dynamic color, dark mode, light/dark/system control.
- [motion.md](motion.md) — `MotionPresets` named slots; the never-inline rule for `tween` / `spring`; AnimatedContent patterns.
- [playground.md](playground.md) — The catalog at `Playground`, page map, conventions for adding a primitive.
- [observability.md](observability.md) — Firebase Analytics + Remote Config + A/B experiments wiring; identity sync; opt-in flag.

## Cross-references with `demo-web/docs`

Where conventions translate 1:1 across web and Android (semantic tokens, motion preset philosophy, playground first), these docs link out to their web siblings. Where the implementation differs (TanStack Query vs StateFlow, TanStack Form vs FormState, CSS custom properties vs ColorScheme), the Android doc is self-contained.
