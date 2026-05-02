# Agent Conventions — demo-android

These are the guardrails any agent (or human) working inside `demo-android/` must follow. They mirror the discipline established in `demo-web/AGENTS.md`, adapted for Android idioms.

## Playground first

Before building any UI, check `ui/playground/` for the component or pattern. Reuse what's there. If something is missing, either add it to the playground first, or stop and ask the user.

The Material 3 catalog at `/playground` is the canonical reference for typography, colors, components, forms, feedback, overlays, data, patterns, motion, and observability. Production screens cite the playground; they don't fork it.

## Semantic Material tokens, not raw hex

For any themable UI, consume `MaterialTheme.colorScheme.*` (`primary`, `onPrimary`, `surface`, `surfaceVariant`, `onSurfaceVariant`, `outline`, `error`, `errorContainer`, etc.) and `MaterialTheme.typography.*`. Never `Color(0xFF...)` directly. Documented exceptions: brand illustrations, password-strength zone colors — listed in `docs/theming.md`.

## Motion via presets, never inline

Never inline `tween(...)`, `spring(...)`, or `keyframes { ... }` on a `Modifier.animateContentSize` / `AnimatedContent` / `animate*AsState` call. Always pull from `useMotion()` named slots: `pageEnter`, `fadeInUp`, `tabSwitch`, `listItem(i)`, `otpDigit(i)`, `pressable`, etc. New motion belongs in `motion/MotionPresets.kt` first.

## Forms via `FormState`, never raw `mutableStateOf` per field

Use `rememberFormState(initial, schema, onSubmit)` for any non-trivial form. One `FormState` per step in multi-step flows (don't merge sign-in and sign-up into one giant state). Field validation lives in the `schema` lambda built from `Validator` combinators (`required`, `email`, `min`, `refine`).

## Data fetching via Repository → ViewModel → `UiState`

- `suspend fun` repositories that return `T` and throw on failure.
- ViewModels expose `StateFlow<UiState<T>>` (`Idle | Loading | Success | Error`).
- Composables `collectAsStateWithLifecycle()` and branch.
- Wrap every auth call in `runAuthCall { ... }` so error envelopes become typed `AuthError.Action(code, message)`.
- Surface errors via the root `SnackbarHostState` from a `LaunchedEffect` listening to a `Channel<UiEvent>`. Never catch-and-toast inline at the click site.

## Sync the docs

When behavior in any of these areas changes — auth, networking, forms, theming, motion, playground, observability — update the matching file in `docs/`. Add a new doc when a new concern emerges.

## Validate after substantive changes

Run, in order:

```bash
./gradlew :app:lint :app:detekt
./gradlew :app:testDevDebugUnitTest
```

Instrumented tests (`./gradlew :app:connectedDebugAndroidTest`) need an emulator and are optional during iteration. Run them before declaring a feature done.

## Single source of truth for versions

All dependency versions live in `gradle/libs.versions.toml`. Don't pin versions inline in `app/build.gradle.kts`.

## Single Activity, type-safe Navigation

One `MainActivity`. All navigation goes through `AppNavHost.kt` using type-safe `@Serializable` destinations. New screens add a `Destination` and a `composable<...>` block — they don't create new activities.
