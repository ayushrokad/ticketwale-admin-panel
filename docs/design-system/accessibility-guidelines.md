# Accessibility Guidelines (`accessibility-guidelines.md`)

**Authority:** Design Audit Section 3, Findings F1–F14, Tasks T7 & T9

---

## 1. Color Contrast & Appearance Modes
- **Minimum Ratios:** `>= 4.5:1` for all normal UI text (`12px+`), `>= 3.0:1` for graphics, chart series, focus rings, and control borders across **Light**, **Dark**, and **Increased Contrast** (`@media (prefers-contrast: more)` / `[data-contrast="more"]`) modes.
- **Raised Dark Surface Controls:** Inputs/controls inside `.surface-raised` (`#1F2620`) use `--control-border-raised` (`#667369`, `3.11:1`) rather than base `#5E6A61` (`2.74:1`).

## 2. Non-Color Encoding & Accessible Charts
- Status pills always pair text labels with distinct shape markers (e.g., diamond for `Failed`, hollow ring for `Pending Verification`, circle for `Verified Paid`).
- Every chart MUST include:
  1. Distinct line weight/dash style (`solid`, `dashed`, `dotted`) + distinct point marker shape (`circle`, `square`, `diamond`).
  2. Direct end-of-line data labels + muted `12px` axis labels & light gridlines.
  3. A one-line plain-text summary directly above the chart.
  4. An interactive `Chart` / `Data table` segmented toggle rendering an accessible tabular-nums HTML `<table>`.

## 3. Keyboard, Hit Targets, Motion & Screen Readers
- **Keyboard Focus:** Every interactive element uses `:focus-visible { outline: 2px solid var(--focus-ring); outline-offset: 2px; }`.
- **Hit Targets:** `28px` minimum (`36px` standard buttons/inputs); `@media (pointer: coarse)` expands interactive targets to **`44px`**.
- **Reduced Motion:** `@media (prefers-reduced-motion: reduce)` collapses transitions to `0.01ms` (no slide/scale motion).
- **Accessible Labels:** Every `<input>` requires an associated `<label>`, every icon-only `<button>` requires `aria-label` + visible tooltip, every `<svg role="img">` requires an `aria-label`, and `200%` zoom must produce zero horizontal overflow or text overlap.
