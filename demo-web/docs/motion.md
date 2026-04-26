# Motion

Animations come from `motion/react` (Framer Motion). **Never set `initial` / `animate` / `exit` / `transition` inline on a `motion.*` element.** Every animation is a named slot on a preset, accessed via `useMotion()` and spread onto the element.

```ts
// ✓ correct
const { variants } = useMotion();
<motion.div {...(variants.fadeInUp as MotionProps)}>…</motion.div>

// ✗ wrong — inline values bypass the preset system
<motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} />
```

## Why presets

A single toggle in the theme switcher swaps every animation in the app. Useful for:

- Respecting `prefers-reduced-motion` (the `none` preset makes everything instant).
- Tuning animation personality globally.
- Keeping motion consistent across components.

## Presets

Defined in [src/lib/motion-presets.ts](../src/lib/motion-presets.ts):

| Preset | Personality |
|---|---|
| `standard` | Default — fade + slide, eased durations |
| `subtle` | Fade only, shorter durations |
| `playful` | Spring physics, bouncier |
| `none` | Instant — used when `prefers-reduced-motion` is set or chosen manually |

## Provider + hook

[src/lib/motion-provider.tsx](../src/lib/motion-provider.tsx):

- Persists choice in `localStorage`.
- Auto-detects `prefers-reduced-motion` and applies `none` when set (unless user chose otherwise).
- `useMotion()` returns `{ presetId, variants, setPreset, availablePresets }`.

## Named variants

Each preset implements every slot in `MotionVariants`. Use the slot that matches the semantic role — don't pick by visual effect.

| Slot | Use for |
|---|---|
| `pageEnter` | Route transitions (wrap `<Outlet />` — see `AnimatedOutlet` in `__root.tsx`) |
| `fadeInUp` | Cards, hero sections, default entrance |
| `fadeInDown` | Page headers |
| `fadeIn` | Opacity-only reveals (pills, subtle text) |
| `scaleIn` | Verification / reset panels |
| `fadeInView` / `fadeInUpView` | Scroll-triggered (`whileInView`) |
| `tabSwitch` | Tab-content horizontal slide inside `AnimatePresence` |
| `tabTitle` | Tab title/description vertical slide inside `AnimatePresence` |
| `formSwitch` | Multi-mode form switching inside `AnimatePresence` |
| `cardContainer` / `cardItem` | Staggered grid (animate on mount) |
| `cardContainerInView` / `cardItem` | Staggered grid (animate on scroll) |
| `listItem(i)` | Staggered list rows — pass the index |
| `heroItem(delay)` | Hero cascade — pass the delay |
| `otpDigit(i)` | OTP digit entrance |
| `pressable` | Hover/tap for interactive wrappers |
| `qrReveal` | QR code step in 2FA setup |
| `scaleReveal` | Backup codes panel |

## AnimatePresence for tabs

[src/routes/login.tsx](../src/routes/login.tsx) is the reference pattern:

```tsx
<AnimatePresence mode="wait">
    <motion.div key={activeTab} {...(variants.tabSwitch as MotionProps)}>
        …title / description…
    </motion.div>
</AnimatePresence>

<Tabs value={activeTab}>
    <TabsContent value="email" forceMount className={cn(activeTab !== 'email' && 'hidden')}>
        <EmailPasswordForm />
    </TabsContent>
    {/* …more tabs… */}
</Tabs>
```

- `mode="wait"` — exit completes before enter begins.
- `key={activeTab}` — tells motion which child is leaving/entering.
- `TabsContent forceMount` + conditional `hidden` — keeps the element mounted so motion can run the exit animation.

## Type casting

Slots are typed as `Partial<MotionProps>` so they're composable. Cast at the spread site when TS complains:

```ts
{...(variants.fadeInUp as MotionProps)}
```
