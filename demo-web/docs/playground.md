# Playground

The `/playground` route is the **canonical catalog** of every UI primitive and pattern the demo uses. Before building any UI, look here first — reuse rather than hand-roll.

Live at [http://localhost:3001/playground](http://localhost:3001/playground) in dev.

Layout: [src/routes/playground.tsx](../src/routes/playground.tsx) — sticky sidebar + `<Outlet />`, with a mobile drawer (`Sheet`) under `lg`. Hub page: [src/routes/playground/index.tsx](../src/routes/playground/index.tsx).

## Page map

| Page | File | Contents |
|---|---|---|
| Overview | [playground/index.tsx](../src/routes/playground/index.tsx) | Section hub |
| Typography | [playground/typography.tsx](../src/routes/playground/typography.tsx) | Heading + text scales |
| Colors | [playground/colors.tsx](../src/routes/playground/colors.tsx) | Semantic token palette |
| Components | [playground/components.tsx](../src/routes/playground/components.tsx) | Button variants/sizes, Badge, Avatar (+ group), Tabs, Separator |
| Forms | [playground/forms.tsx](../src/routes/playground/forms.tsx) | Input types + states, Textarea, Select, Checkbox, Switch, Progress, composed TanStack-Form example |
| Feedback | [playground/feedback.tsx](../src/routes/playground/feedback.tsx) | Alerts, Skeletons, Spinners |
| Overlays | [playground/overlays.tsx](../src/routes/playground/overlays.tsx) | Dialog, Sheet, Tooltip, Dropdown |
| Data Display | [playground/data.tsx](../src/routes/playground/data.tsx) | Tables, Accordion, ScrollArea |
| Patterns | [playground/patterns.tsx](../src/routes/playground/patterns.tsx) | Landing (hero, feature grid, pricing, testimonials, FAQ) + Dashboard (KPI cards, activity feed, action grid) |
| Observability | [playground/observability.tsx](../src/routes/playground/observability.tsx) | Analytics tester, Remote Config viewer, A/B experiment harness — see [observability.md](./observability.md) |

## How to use it

1. **Starting a new UI task** — open the matching playground page. Copy the usage shown there as the baseline; the variants demonstrated in the playground are the *only* ones we expect in production code.
2. **Picking a primitive** — e.g. need a Select? Confirm size/variant/states in `playground/forms.tsx` before importing `Select` and configuring it differently.
3. **Picking a pattern** — e.g. a feature grid or KPI cards? Start from the rendered version in `playground/patterns.tsx` and adapt.

## Adding a new primitive or pattern

If the playground doesn't cover what you need, **stop and ask** before building.

Once approved:

1. **Add the demo to the right page.** Put the new primitive next to its peers (button → `components.tsx`, form input → `forms.tsx`, pattern → `patterns.tsx`, etc.). Cover the variants/sizes/states the real usage will need.
2. **If a new page is warranted**, create `src/routes/playground/<slug>.tsx` as a `createFileRoute('/playground/<slug>')` and:
   - Add an entry to `NAV_SECTIONS` in [playground.tsx](../src/routes/playground.tsx).
   - Add a card to the hub in [playground/index.tsx](../src/routes/playground/index.tsx).
3. **Now consume it from the real app.** The playground entry is the canonical reference — if a prod usage diverges, update the playground to match.

Motion: playground demos use the same `useMotion()` variants the rest of the app uses — see [motion.md](./motion.md).

## Never hand-roll primitives

A one-off primitive built directly in a route or feature file is a bug — the catalog falls out of sync and the next agent has no reference. Everything in [src/components/ui/](../src/components/ui/) is demoed in the playground. If a primitive is missing, add it to `components/ui/` **and** the playground.
