# DS-01 — Master Design Foundations Specification (T1–T9)

**Authority:** `Ticketwale Super Admin Design Audit and Antigravity Task Plan.md`  
**Status:** Rebuilt & Verified Across Light, Dark, and Increased Contrast  
**Implementation Files:**
- 3-Layer Tokens: [tokens.css](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/tokens.css)
- Shared Component Library: [components.css](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/components.css)
- Token-Driven Foundations Preview: [01-foundations.html](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/01-foundations.html)

---

## 1. Visual Direction & Core Rules

1. **Three Luminance-Stepped Surfaces (F2):**   
   - `--bg-canvas` (`#F2F4F3` light / `#0B0E0C` dark)
   - `--bg-surface` (`#FFFFFF` light / `#151A16` dark) — `1.10:1` surface step removes the need for default card borders.
   - `--bg-raised` (`#FFFFFF` + soft shadow light / `#1F2620` + top `1px` inner highlight dark) for popovers and slide-over drawers.
   - Separators (`--separator`: `#D9DEDB` / `#2A332C`) appear strictly between table rows and section headings.
   - Controls (inputs, checkboxes, outline buttons) enforce `>= 3:1` edge contrast (`--control-border` / `--control-border-raised`).
   - Increased Contrast (`@media (prefers-contrast: more)` and `[data-contrast="more"]`) automatically adds a `1px solid var(--control-border)` card edge and boosts secondary/tertiary text contrast.
2. **Restrained Interactive Brand Usage (F3 / F12):**
   - `--brand-vivid` (`#A3D934`) is removed from UI tokens.
   - Olive-lime `--accent-fill` (`#A5C94B`) with `--accent-on-fill` (`#18201A`, `8.77:1`) is used for **one Primary CTA button per view (Option B)**.
   - Neutral filled secondary buttons use charcoal `--neutral-fill` (`#28332B` light / `#E5EAE6` dark).
   - Lime is **never** used as text on light backgrounds; interactive links use `--accent-text` (`#3F540F` light = `8.45:1`, `#B9DB6A` dark = `11.25:1`).
3. **Borderless Status Pills & Distinct Shapes (F8):**
   - Tinted fill + distinct shape marker + `>= 5.4:1` text (zero pill borders).
   - `Failed / Critical` uses a rotated diamond marker (`<polygon>`) rather than a circle dot so red/green statuses never rely on color alone.
4. **Decoupled Accessible Chart Palette (F4):**
   - Chart colors never reuse interactive lime `#A5C94B` and include line dash, point marker shape, direct end-of-line labels, a one-line summary above the chart, and a `Chart` / `Data table` toggle:
     - `Total GMV`: `#18201A` / `#F1F4F1` — thicker solid, no marker
     - `Platform Revenue`: `#5B7718` / `#9CBF3F` — solid, circle markers
     - `Collected Cash`: `#1D4ED8` / `#6EA0FF` — dashed, square markers
     - `Organizer Payable`: `#B45309` / `#F5A524` — dotted, diamond markers
5. **Typography & 12px Floor (F5 / F11 + Typography Override):**
   - **`Google Sans Flex`** primary UI typeface (SIL OFL-1.1, variable weights `400–600`, explicit override over `Inter`) + `JetBrains Mono` for IDs (`#TW-...`) + mandatory `tabular-nums` (`tnum`) on financial figures and counts.
   - Apple-style text aliases: `Large Title` (`28px / 600`), `KPI` (`30px / 600`), `Title` (`19px / 600`), `Headline` (`15px / 600`), `Body` (`14px / 400`), `Callout` (`13px / 500`), `Footnote` (`12px / 400`), `Caption` (`12px / 500`). **No visible text below `12px`.**
6. **Numeric Spacing & Concentric Radii (F7):**
   - Numeric tokens: `--space-1` (`4px`), `--space-2` (`8px`), `--space-3` (`12px`), `--space-4` (`16px`), `--space-5` (`20px`), `--space-6` (`24px`), `--space-8` (`32px`), `--space-12` (`48px`).
   - Concentric nesting: `R_inner = max(4px, R_outer - padding)`.
7. **Accessibility & Interaction States (F13 / F14):**
   - Visible `:focus-visible` ring (`2px` `--focus-ring`, `2px` offset).
   - Hit targets: `28px` minimum (`36px` standard buttons), scaling to `44px` under `@media (pointer: coarse)`.
   - `@media (prefers-reduced-motion: reduce)` suppresses slide/scale animations.
   - Icon-only buttons require `aria-label` and visible tooltip.
8. **T10 Glass Effects:** Deferred (`backdrop-filter` not applied to cards or surfaces).
