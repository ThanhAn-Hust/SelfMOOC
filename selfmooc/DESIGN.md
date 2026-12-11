# SelfMOOC Design System (Locked)

## Palette Tokens (`app/globals.css`)
- `--color-bg`: `#f4f7fb` (canvas background)
- `--color-surface`: `#ffffff` (cards, modals, drawers)
- `--color-ink`: `#111827` (primary text)
- `--color-muted`: `#6b7280` (secondary text & labels)
- `--color-accent`: `#2563eb` (primary action & active navigation)
- `--color-accent-hover`: `#1d4ed8`
- `--color-accent-ink`: `#ffffff`
- `--color-border`: `#e2e8f0`
- `--color-success`: `#059669`
- `--color-warning`: `#d97706`
- `--color-danger`: `#e11d48`

## Typography & Hierarchy
- Primary UI typeface: `Nunito` (`next/font/google` with `vietnamese`, `latin` subsets), fallback `system-ui, sans-serif`.
- Display headings use `overflow-wrap: break-word; min-width: 0`.
- Sentence case labels without tracked all-caps eyebrows.

## Layout & Motion Rules (Hallmark Floor)
- `overflow-x: clip` on `html` and `body`.
- Zero `transition: all`; animate only `color`, `background-color`, `border-color`, `transform`, and `opacity`.
- `:focus-visible` ring (`2px solid var(--color-accent)`) on all interactive controls.
- `prefers-reduced-motion: reduce` disables animations and transitions.
- All UI icons use `lucide-react` SVG icons (no emoji icons in navigation, headers, or forms).
