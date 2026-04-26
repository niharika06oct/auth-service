# Theming

Material 3 + Material You is the Android-native equivalent of the semantic-token system in `demo-web`. We use it directly — no custom theme registry, no CSS-in-Kotlin layer. The discipline is identical: consume semantic roles, never raw colors.

## The rule

> Composables read color from `MaterialTheme.colorScheme.*` and typography from `MaterialTheme.typography.*`. Raw `Color(0xFF...)` calls are forbidden in themable UI.

Documented exceptions:

- Brand illustrations and logos
- Password-strength bar zone colors (red / amber / green) — these are conventional, not semantic
- Code highlighting, charts

Any new exception belongs in this list, not buried in component code.

## Modes

We ship three modes — `System`, `Light`, `Dark` — backed by `enum class ThemeMode`. The current mode is persisted in DataStore and exposed via `ThemeController`.

```kotlin
enum class ThemeMode { System, Light, Dark }
```

We do **not** replicate the multi-theme registry from `demo-web` (Notion / Linear / Vercel / Mastercard). Android users expect their device's dynamic palette. Adding a fourth named "theme" goes against that grain.

## Dynamic color

`DemoTheme` chooses a `ColorScheme` like this:

1. If `Build.VERSION.SDK_INT >= S` (API 31), use `dynamicLightColorScheme(LocalContext.current)` / `dynamicDarkColorScheme(LocalContext.current)`. The OS-derived palette honors the user's wallpaper and accessibility settings.
2. Otherwise, use the manual fallback `ColorScheme`s defined in `theme/Color.kt` (a brand-seed-derived light + dark pair).

`isSystemInDarkTheme()` resolves the `System` mode. `Light` and `Dark` force the choice.

## Semantic roles you'll use

| Role | When |
|---|---|
| `primary` / `onPrimary` | Primary CTAs, brand accents |
| `secondary` / `onSecondary` | Secondary CTAs, chips |
| `tertiary` / `onTertiary` | Highlight accents, less common |
| `surface` / `onSurface` | Cards, sheets, default backgrounds |
| `surfaceVariant` / `onSurfaceVariant` | Lower-emphasis surfaces, subtle dividers |
| `surfaceContainer*` | Elevation tiers (Low / Lowest / Highest / etc.) |
| `outline` / `outlineVariant` | Borders, dividers |
| `background` / `onBackground` | App-wide background (rarely needed; prefer surface) |
| `error` / `onError` / `errorContainer` / `onErrorContainer` | Error states |

Avoid `Color(...)` everywhere else.

## Typography

`Type.kt` defines a Material 3 type scale (`Display`, `Headline`, `Title`, `Body`, `Label`) using the system Roboto by default. Components consume `MaterialTheme.typography.headlineSmall`, `bodyLarge`, etc.

If you need a custom typeface (e.g. Inter), drop `.ttf` files into `app/src/main/res/font/`, declare a `FontFamily.Provider`, and override the relevant `TextStyle` `fontFamily`s in `Typography(...)`.

## Shape

`Shape.kt` defines `MaterialTheme.shapes`'s small / medium / large. Defaults are good; only tweak for brand reasons.

## Adding a screen-level color

1. Identify the closest semantic role. 95% of the time `surface`, `surfaceVariant`, or `primary` covers it.
2. If genuinely missing, propose adding it to the `ColorScheme` extension (we keep extras as Compose `compositionLocalOf<DemoColors>` extensions to avoid forking Material).
3. Document the addition in this file.

## Theme switcher

The theme controls live in top app bars through `ThemeControls`, including the default login screen. The visible switch toggles directly between `Light` and `Dark`; the gear menu exposes the full `System` / `Light` / `Dark` mode list plus every `DesignPreset`.

## Status / nav bar

`MainActivity` calls `enableEdgeToEdge()`. Compose's `WindowInsets` plumbing handles the rest. We don't set status-bar colors manually.

## Cross-reference

The web sibling at [demo-web/docs/theming.md](../../demo-web/docs/theming.md) carries the same "semantic tokens, never raw" discipline, but its registry includes multiple named themes that don't translate to Android.
