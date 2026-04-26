# Playground

The playground is a self-contained design-system catalog at `Playground` in the running app. It serves the same role as `demo-web/playground` — every primitive used in production has to live here first, with examples covering all variants and states.

## Why it exists

When a new screen needs a button, a chip, an OTP input, or a dialog, the implementer:

1. Opens the playground.
2. Confirms the component is there in the variant they need.
3. Copies the pattern.

If a primitive is missing, **stop and add it to the playground first** (or ask the user). This keeps production code rhythmically consistent and prevents one-off forks.

## Layout

`PlaygroundScaffold.kt` adapts to window size:

- `WindowWidthSizeClass.Medium+` (~600dp+, foldables, tablets) → permanent `NavigationRail` with sections.
- Below Medium → top app bar with a menu icon that opens a `ModalNavigationDrawer` carrying the same nav.

The right panel hosts an inner `NavHost` so each sub-page is deep-linkable: `authdemo://playground/components` jumps straight to the Components page.

## Page map

| Section | Page | What it covers |
|---|---|---|
| Foundations | Typography | Material 3 type scale (`Display`, `Headline`, `Title`, `Body`, `Label`) at every size + line-height |
| Foundations | Colors | Every `ColorScheme` role swatch (light + dark variants side by side) |
| Foundations | Motion | Side-by-side demo of every `MotionPresets` slot |
| Components | Components | Buttons (filled, tonal, outlined, text, elevated; sizes; with leading/trailing icons), `IconButton`, `Chip`, `Badge`, `Avatar`, `Switch`, `Slider`, `Tabs`, `Divider` |
| Components | Forms | `OutlinedTextField`/`TextField` variants, `DropdownMenuBox`, `Checkbox`, `RadioButton`, `Switch`, `Stepper`, OTP input, password strength, composed `FormState` example |
| Components | Feedback | `Snackbar`, `BannerAlert`, `CircularProgressIndicator`, `LinearProgressIndicator`, custom shimmer skeletons |
| Components | Overlays | `AlertDialog`, `BasicAlertDialog`, `ModalBottomSheet`, `DropdownMenu`, `PlainTooltip` / `RichTooltip` |
| Components | Data | `ListItem` rows, `ExpandableCard` (Accordion), `LazyColumn` data-table layout |
| Patterns | Patterns | Login-style hero, dashboard KPI grid, activity feed, FAQ accordions |
| Observability | Observability | Analytics tester (manual events), Remote Config viewer, A/B experiment harness |

## Conventions

Every page:

- Uses `useMotion()` for entrance animations on the page wrapper.
- Wraps groups in `PlaygroundSection` (Card with header + description + content).
- Demonstrates **every variant** of a primitive — not just "the one we use".
- Shows realistic content. Lorem ipsum and "Button" labels lie about typographic weight.

## Adding a primitive

1. Implement the Composable somewhere appropriate (`ui/components/` for cross-feature reusables, or inline within a feature).
2. Open the relevant playground page (`Components`, `Forms`, etc.) and add a `PlaygroundSection` showing every variant + state.
3. Update [docs/playground.md](playground.md) (this file's "Page map" table) if the primitive justifies a new section.
4. Reference it from production code.

## What's not in the playground

- Auth flows (`Login`, `Dashboard`, `Profile`, `Security`) — they exercise real backend calls and have their own routes.
- Anything bound to a single screen (e.g., the Dashboard's specific KPI cards) — abstract it first if you want it cataloged.
- Live Firebase data — the Observability page uses local fake events plus optional real Remote Config reads.
