# SelfMOOC Design System — "Paper & Chalkboard" (Locked)

## 1. Color Tokens (`app/globals.css`)
- **Canvas & Surfaces (90%):**
  - `--bg-canvas`: `#F7F5F0` (warm paper canvas)
  - `--bg-surface`: `#FFFFFF` (cards, modals, drawers, header, sidebar)
  - `--bg-subtle`: `#EFECE4` (subtle inset rows, pills, table headers)
  - `--border-subtle`: `#E4DFD3` (default `1px` structural border)
  - `--border-strong`: `#CFC8B8` (hover / active border)
- **Ink:**
  - `--ink-primary`: `#1C1B18`
  - `--ink-secondary`: `#4A463E`
  - `--ink-muted`: `#6B665C`
- **Brand & Semantic (8% / 2%):**
  - `--brand-primary`: `#1F5E5B` (chalkboard teal-green, primary actions & active nav)
  - `--brand-primary-hover`: `#184C49`
  - `--brand-tint`: `#E6F0EF`
  - `--brand-accent`: `#D4652A` (warm terracotta highlight)
  - `--brand-accent-tint`: `#FBECE3`
  - `--status-success`: `#2B7A4B`
  - `--status-danger`: `#C43E3E`
  - `--status-warning`: `#B7791F`

## 2. Typography (`app/layout.tsx`)
- Display: `Bricolage Grotesque` (`--font-display`)
- Body / UI: `Be Vietnam Pro` (`--font-sans`)
- Monospace / Numeric: `JetBrains Mono` (`--font-mono`, `font-mono tabular-nums` on grades, timers, student codes, counters)
- 5-Level Scale:
  1. Page Title: `22px` mobile / `26px` desktop, `font-semibold`, `tracking-[-0.02em]`
  2. Section Title: `17–18px`, `font-semibold`
  3. Card / Item Title: `15px`, `font-medium`
  4. Body: `14–15px`, `leading-relaxed`
  5. Caption / Label / Table Header: `12–13px`, sentence case (no `uppercase tracking-widest` eyebrows)

## 3. Surfaces, Radius, Icons & Motion
- Radii: `--radius-sm` (`6px`), `--radius-md` (`10px`), `--radius-lg` (`14px`). No `rounded-3xl`, `rounded-[2rem]`, or `rounded-[3rem]`.
- Borders: `1px solid var(--border-subtle)` instead of heavy drop shadows or `border-4` / `border-b-8`. Separate sub-items with `divide-y` or `--bg-subtle` rather than nested card-in-card.
- Icons: `lucide-react` SVG icons (`strokeWidth={1.75}`, `16px` inline, `18–20px` nav, `28–32px` empty state). No UI emojis.
- Motion: `150ms ease-out` on `color`, `background-color`, `border-color`, `opacity`, and `transform` only; `prefers-reduced-motion: reduce` supported. Zero `transition-all`, `animate-bounce`, or `animate-ping`.
- Overflow & Focus: `overflow-x: clip` on `html, body`; `:focus-visible` `2px solid var(--brand-primary)` on all interactive controls.
