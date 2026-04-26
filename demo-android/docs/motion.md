# Motion

Compose ships first-class animation APIs (`AnimatedContent`, `AnimatedVisibility`, `animate*AsState`, `updateTransition`, `Modifier.animateContentSize`). What it lacks is a convention for *naming* the motion you use across screens. We borrow the convention from `demo-web/docs/motion.md` verbatim.

## The rule

> Never inline `tween(...)`, `spring(...)`, or `keyframes { ... }` on a Composable. All motion values come from `useMotion()` named slots.

```kotlin
// BAD — bespoke spec at the call site
AnimatedVisibility(
    visible = open,
    enter = fadeIn(tween(220)) + slideInVertically(),
    exit = fadeOut(tween(180)),
) { Body() }

// GOOD — named preset
val motion = useMotion()
AnimatedVisibility(
    visible = open,
    enter = motion.fadeInUp.enter,
    exit = motion.fadeInUp.exit,
) { Body() }
```

## `MotionPresets`

Defined in `motion/MotionPresets.kt`. A data class with one property per named slot:

| Slot | Shape | Used for |
|---|---|---|
| `pageEnter` | `EnterTransition` + `ExitTransition` | Route transitions inside `AppNavHost` |
| `fadeInUp` | `EnterTransition` + `ExitTransition` | Cards, hero sections |
| `fadeInDown` | `EnterTransition` + `ExitTransition` | Alerts, snackbars sliding in |
| `fadeIn` | `EnterTransition` + `ExitTransition` | Opacity-only reveals |
| `scaleIn` | `EnterTransition` + `ExitTransition` | Verification panels, modals |
| `tabSwitch` | `ContentTransform` for `AnimatedContent` | Tab content in `LoginScreen` |
| `tabTitle` | `ContentTransform` | Tab titles slide above tab content |
| `formSwitch` | `ContentTransform` | Multi-mode forms (sign-in / sign-up) |
| `cardContainer` / `cardItem` | `EnterTransition` + `ExitTransition` | Staggered grids |
| `listItem(index)` | `(Int) -> EnterTransition` | Staggered list rows |
| `heroItem(delay)` | `(Long) -> EnterTransition` | Hero cascade timing |
| `otpDigit(index)` | `(Int) -> EnterTransition` | OTP digit entrance |
| `pressable` | `AnimationSpec<Float>` for `animateFloatAsState` | Hover/press scale |
| `qrReveal` / `scaleReveal` | `EnterTransition` | QR & confirmation panels |

The names match `demo-web` 1:1 so cross-team readers don't have to translate.

## Registry

`MotionPresetRegistry` exposes four full sets:

- `standard` — fade + slide, eased (default)
- `subtle` — fade only, shorter durations
- `playful` — spring physics, bouncier
- `none` — zero-duration `tween(0)` everywhere (used for accessibility)

The active set lives on a `CompositionLocalProvider<MotionPresets>`. Resolution order:

1. User override persisted in DataStore (`motion-preset`).
2. `ReducedMotion.shouldDisable()` → `none`.
3. Default → `standard`.

`useMotion()` is just `LocalMotion.current`.

## `AnimatedContent` pattern

```kotlin
val motion = useMotion()
AnimatedContent(
    targetState = activeTab,
    transitionSpec = { motion.tabSwitch },
    label = "tab-switch",
) { tab ->
    when (tab) { /* ... */ }
}
```

For cases where the underlying child needs to remain in the layout for accessibility (analogous to web's `forceMount`), use a `Box` and toggle `Modifier.alpha(if (active) 1f else 0f)`.

## Accessibility

`ReducedMotion.kt` reads `Settings.Global.TRANSITION_ANIMATION_SCALE` and the `AccessibilityManager.isReduceMotionEnabled` (where available). When disabled, `MotionProvider` swaps in the `none` preset. This is the Android equivalent of `prefers-reduced-motion`.

A user override in Profile lets people pick `Standard / Subtle / Playful / None` regardless of system setting.

## Adding a new slot

1. Add the property to `MotionPresets`.
2. Define it across all four registry sets in `MotionPresetRegistry`.
3. Update `playground/pages/MotionPage.kt` so the new slot is demoed.
4. Update this doc's table.

## Performance notes

- Prefer `AnimatedVisibility` over manual `animateFloatAsState(if (visible) 1f else 0f)` — it short-circuits layout when fully hidden.
- For lists, never animate every row's enter on initial composition. Use `.listItem(index)` for the first paint only; subsequent additions can animate via `LazyListState` + `animateItemPlacement()`.
