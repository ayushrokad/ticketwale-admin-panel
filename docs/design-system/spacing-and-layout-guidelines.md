# Spacing & Layout Guidelines (`spacing-and-layout-guidelines.md`)

**Authority:** Design Audit F2, F7, F9, F10  

---

## 1. Numeric Spacing Scale (`4px` / `8pt` Foundation)

| Token | Value | Application |
| :--- | :---: | :--- |
| `--space-1` | `4px` | Inline icon/text micro gaps, segmented toggle internal pad |
| `--space-2` | `8px` | Compact control gaps, field label-to-input gap, concentric inner gap |
| `--space-3` | `12px` | **Bezeled control padding**, table cell padding, compact gaps |
| `--space-4` | `16px` | Standard grid gap, card internal stack gap |
| `--space-5` | `20px` | **Standard card padding**, utility icon size (`20px`) |
| `--space-6` | `24px` | **Bezel-less control group gap**, section card padding, page horizontal gutter |
| `--space-8` | `32px` | Vertical separation between major page sections |
| `--space-12` | `48px` | Page bottom breathing room & empty-state vertical padding |

---

## 2. Concentric Radius & Border Rules
- **Concentric Formula:** `R_inner = max(4px, R_outer - padding)`.
  - `--radius-xs`: `4px` (Keycaps, tooltips)
  - `--radius-sm`: `8px` (Buttons, inputs, inner elements inside `16px` containers w/ `8px` gap)
  - `--radius-md`: `12px` (Standard cards, data tables)
  - `--radius-lg`: `16px` (Raised drawers, modals, concentric outer containers)
  - `--radius-pill`: `9999px` (Status pills)
- **Borders:** Zero default borders on `.tw-card` (added automatically via `--card-border-width: 1px` under `prefers-contrast: more`). Never nest bordered containers inside bordered cards.

---

## 3. Responsive Grid & Zero-Orphan Layout Rules
- **Container Max Width:** `1480px` fluid inside workspace.
- **Grid Rules:** Use `repeat(auto-fit, minmax(...))` or explicit responsive column tracks (`6×2` / `5×2` for 12/10-item grids) with `align-items: stretch` so side-by-side cards align at equal height with **zero orphaned trailing items** across `1280px`, `1440px`, `1480px`, and `720px` (`200%` zoom).
- **Breakpoints:** Desktop `>= 1280px` (12 cols) · Tablet `768–1279px` (8 cols) · Mobile `< 768px` (4 cols; single-column card/table stacks; `0` horizontal page overflow).
