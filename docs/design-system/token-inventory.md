# T0 — Token Inventory & Recon Report (Read-Only Audit)

**Task:** T0 (`Ticketwale Super Admin Design Audit and Antigravity Task Plan.md`)  
**Scope Audited:** `H:\Ayush Work\Ticketwale Super Admin v1`  
**Audit Date:** 2026-12-04  
**Read-Only Status:** Completed prior to modifying any source files. Before screenshots captured at [before-light-1440.png](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/qa/screenshots/before-light-1440.png) and [before-dark-1440.png](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/qa/screenshots/before-dark-1440.png).

---

## 1. Existing Token, Theme & Global Style Locations

No external application codebase (`package.json`, React/Next.js app, or Tailwind config) exists in the workspace. All existing visual tokens and styles live in the DS-01 prototype and docs:

| File | What Lives Here | Lines |
| :--- | :--- | :--- |
| [01-foundations.html](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/01-foundations.html) | `:root` light tokens (`8–68`), `[data-theme="dark"]` tokens (`70–111`), global reset/typography (`113–126`), component/page CSS (`128–506`), theme switcher JS (`805–815`), hard-coded inline swatch/chart styles (`578–785`). | `1–833` |
| [01-foundations.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/01-foundations.md) | Token specification tables (`24–143`) and `:root` CSS block (`160–223`). | `1–224` |
| [01-task01-audit-and-preparation.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/01-task01-audit-and-preparation.md) | Referenced summary tokens from preliminary DS-01. | `71–89` |
| [01-main-dashboard.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/pages/01-main-dashboard.md) | Earlier preliminary palette (`#F5F7F3`, `#A3D934`, `#E4E8E0`, `#171B17`, `#5C665C`, `#0F120F`, `#262D26`, `#F3F6F0`) — **out of scope for T0–T9**; flagged for later sync when Dashboard Page 01 starts. | `107–108` |

---

## 2. Hard-Coded Hex Inventory (`design-system/01-foundations.html`)

Automated scan detected **108 lines containing hex literals** in `design-system/01-foundations.html`:
- **44** in `:root` light token definitions (`L10–L61`)
- **20** in `[data-theme="dark"]` token definitions (`L71–L107`)
- **1** hard-coded CSS rule bypassing tokens:
  - `L156` `.brand-mark { color: #18201A; }` → map to `var(--accent-on-fill)`
- **43** inline HTML hex literals (`L556–L785`):
  - `L578–L608` Brand swatch chips & `data-hex` attributes (`#F5F9EA`, `#3F540F`, `#E9F3CE`, `#D4E79E`, `#18201A`, `#A5C94B`, `#A3D934`, `#7FA326`, `#5B7718`, `#FFFFFF`) → replace with token-driven JS generation (T8)
  - `L672–L675` Chart series inline styles & labels (`#6B941B` off-scale light green, `#2563EB`, `#D97706`, `#28332B`, `#E5EAE6`) → replace with semantic chart tokens `--chart-*` (T4)
  - `L556, L569, L575, L615–L646` Prose/caption strings describing old tokens (`#F6F7F8`, `#A3D934`, `#E4E7E9`, `#28332B`, `#556158`, `#6B941B`, `#2563EB`, `#D97706`) → update to reflect single-source tokens (T8)

---

## 3. Border Declaration Inventory (`design-system/01-foundations.html`)

Automated scan detected **36 border declarations** (`10` status border tokens + `26` CSS/inline borders):

| Location | Current Declaration | Audit Issue (F2 / F8) | Proposed Mapping (T2 / T4) |
| :--- | :--- | :--- | :--- |
| `L40, L45, L50, L55, L60, L90..L106` | `--status-*-border` | Used for triple-encoded pills (F8) | **Remove** pill borders; use tint + dot/shape + text |
| `L134` `.doc-topbar` | `border-bottom: 1px solid var(--border-subtle)` | Kept as section separator, stronger contrast needed | `border-bottom: 1px solid var(--separator)` |
| `L188` `.pill-badge` | `border: 1px solid var(--status-warning-border)` | Triple-encoded pill | **Remove border** (fill + dot + text) |
| `L196` `.theme-btn` | `border: 1px solid var(--border-strong)` | Control needs `>= 3:1` edge | `1px solid var(--control-border)` |
| `L242` `.section-head` | `border-bottom: 1px solid var(--border-subtle)` | Section separator | `1px solid var(--separator)` |
| `L257` `.card` | `border: 1px solid var(--border-subtle)` | Default card border causes visual stack (F2) | **Remove default border**; apply `var(--control-border)` only inside `@media (prefers-contrast: more)` |
| `L295, L301` `.swatch` | `border: 1px solid var(--border-subtle)` + hover | Nested border inside card | **Remove** outer border; surface step + subtle swatch chip edge |
| `L337` `.cta-compare` | `border: 1px solid var(--border-subtle)` | Nested border inside card | **Remove** border; separate with spacing / subtle surface |
| `L348, L357` `.btn-sample`, `.btn-secondary` | `border: 1px solid transparent`, `--border-strong` | Tertiary/outline needs `3:1` border | Keep transparent for filled buttons; `--control-border` for outline tertiary |
| `L379, L381` `.type-row` | `border-bottom: 1px solid var(--border-subtle)` | Row separator (approved pattern) | `1px solid var(--separator)` |
| `L395` `.num-box` | `border: 1px solid var(--border-subtle)` | Nested border inside card | **Remove** border; use canvas/subtle surface step or separator |
| `L417, L420` `.space-row` | `border-bottom: 1px solid var(--border-subtle)` | Row separator | `1px solid var(--separator)` |
| `L441` `.radius-box` | `border: 1px solid var(--border-strong)` | Demo box showing edge/elevation | Use `var(--control-border)` for bordered demo, shadow/raised surface for popover demo |
| `L459` `.grid-col` | `border: 1px dashed var(--brand-600)` | F10 dashed lime noise | **Remove border**; solid muted surface tint + secondary text |
| `L477` `.chart-series-item` | `border: 1px solid var(--border-subtle)` | Nested border inside card | **Remove** border; clean spacing/background grouping |
| `L629, L633` inline swatch chips | `border-bottom: 1px solid var(--border-subtle)` | Nested border | Use `1px solid var(--separator)` only where chip meets identical white surface |
| `L655–L667` inline `.status-pill` | `border: 1px solid var(--status-*-border)` | F8 triple encoding | **Remove** pill borders completely |
| `L772` inline icon showcase | `border: 1px solid var(--border-subtle)` | Nested border inside card | **Remove** outer box border; use clean spacing |

---

## 4. Font-Size Floor Violations (`< 12px`)

Automated DOM & CSS scan found **7 occurrences below `12px`** (violating F5 `12px` floor):
- `L308` `.swatch-chip`: `11px` → raise to `12px` (`--text-caption`)
- `L323` `.swatch-hex`: `11px` → raise to `12px` (`--text-footnote` / `--text-caption`)
- `L462` `.grid-col`: `11px` → raise to `12px`
- `L672–L675` (4 inline chart hex captions): `font-size:11px` → raise to `12px`
- `L764–L767` (4 inline radius sub-labels): `font-size:11px` → raise to `12px`

---

## 5. Complete Token Mapping: Before → Proposed (`Ticketwale Design Audit & Task Plan`)

### Surfaces, Borders & Separators

| Current Token | Before (Light / Dark) | Proposed Semantic Token | Proposed (Light / Dark) | Change Rationale |
| :--- | :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F6F7F8` / `#111512` | `--bg-canvas` | **`#F2F4F3`** / **`#0B0E0C`** | F2: Increases canvas-to-surface separation to `1.10:1` |
| `--bg-surface` | `#FFFFFF` / `#181D19` | `--bg-surface` | **`#FFFFFF`** / **`#151A16`** | F2: Stepped card/table layer |
| `--bg-surface-subtle` | `#F9FAFA` / `#1E241F` | `--bg-surface-raised` | **`#FFFFFF`** (+ shadow) / **`#1F2620`** | F2: Elevated popovers/drawers (`1.14:1` step in dark) |
| `--border-subtle` | `#E4E7E9` / `#2A332C` | `--separator` | **`#D9DEDB`** / **`#2A332C`** | F2: Used strictly between rows & sections, not card outlines |
| `--border-strong` | `#CBD1D4` / `#3A463D` | `--control-border` | **`#8B968E`** / **`#5E6A61`** *(see conflict note)* | F2: Achieves `>= 3:1` control edge contrast |

### Text & Interactive Accent

| Current Token | Before (Light / Dark) | Proposed Semantic Token | Proposed (Light / Dark) | Computed Ratio (on Surface) |
| :--- | :--- | :--- | :--- | :--- |
| `--text-display`, `--text-primary` | `#18201A`/`#28332B` · `#FFFFFF`/`#F1F4F1` | `--text-primary` | **`#18201A`** / **`#F1F4F1`** | `16.66:1` / `15.91:1` |
| `--text-secondary` | `#556158` / `#A7B3A9` | `--text-secondary` | **`#4F5B52`** / **`#A7B3A9`** | `7.12:1` / `8.11:1` |
| `--text-muted` | `#68756B` / `#7E8B80` | `--text-tertiary` | **`#66726A`** / **`#8A978D`** | `5.02:1` / `5.79:1` |
| `--brand-500`, `--cta-brand-bg` | `#A5C94B` / `#A5C94B` | `--accent-fill` | **`#A5C94B`** / **`#A5C94B`** | Primary CTA bg (one per view) |
| `--cta-brand-text` | `#18201A` / `#141915` | `--accent-on-fill` | **`#18201A`** / **`#18201A`** | `8.77:1` |
| *(New)* | — | `--accent-fill-hover` / `--accent-fill-pressed` | **`#B6D86A`** / **`#94B83C`** | `10.33:1` / `7.28:1` |
| `--brand-800` | `#3F540F` / `#3F540F` *(bug!)* | `--accent-text` | **`#3F540F`** / **`#B9DB6A`** | `8.45:1` / `11.25:1` (Fixes F1!) |
| `--brand-vivid` | `#A3D934` | **REMOVED FROM UI** | — | F3: Eliminates duplicate lime |
| `--brand-600` | `#7FA326` | `--primitive-olive-600` *(decorative only)* | `#7FA326` | F4: `2.93:1` on white — barred from UI text/charts |
| `--brand-700` | `#5B7718` | `--primitive-olive-700` | `#5B7718` | `5.13:1` on white |
| `--cta-neutral-bg` | `#28332B` / `#F1F4F1` | `--btn-neutral-bg` | **`#28332B`** / **`#E5EAE6`** (or `#2C352E`) | `13.14:1` / `13.68:1` |
| *(New)* | — | `--focus-ring` | **`#1D4ED8`** / **`#8DB4FF`** | `6.70:1` / `8.48:1` (`2px`, `2px` offset) |

### Status Pills & Chart Series

| Status / Series | Before (Light / Dark) | Proposed Light | Proposed Dark |
| :--- | :--- | :--- | :--- |
| **Verified Paid** | `#166534` on `#F0FDF4` + border | `#14703A` on `#E6F5EC` (`5.47:1`, no border) | `#5BD28A` on `#14281D` (`8.16:1`, no border) |
| **Upcoming / Info** | `#1D4ED8` on `#EFF6FF` + border | `#1D4ED8` on `#E8EEFE` (`5.77:1`, no border) | `#8DB4FF` on `#16213D` (`7.66:1`, no border) |
| **Pending Verification** | `#B45309` on `#FFFBEB` + border | `#8A4B08` on `#FDF1DC` (`6.08:1`, no border) | `#F5B74A` on `#2E2410` (`8.54:1`, no border) |
| **Failed / Critical** | `#B91C1C` on `#FEF2F2` + border | `#B42318` on `#FDE9E7` (`5.63:1`, distinct shape) | `#FF8A80` on `#331816` (`7.17:1`, distinct shape) |
| **Draft / Cancelled** | `#4B5563` on `#F3F4F6` + border | `#4A554D` on `#EEF1EF` (`6.84:1`, no border) | `#A7B3A9` on `#1F2620` (`7.12:1`, no border) |
| **Chart: Platform Revenue** | `#6B941B` / `#A5C94B` (off-scale) | **`#5B7718`** (`5.13:1`, circle, solid) | **`#9CBF3F`** (`8.34:1` on surface / `7.33:1` on raised) |
| **Chart: Collected Cash** | `#2563EB` | **`#1D4ED8`** (`6.70:1`, square, dashed) | **`#6EA0FF`** (`6.83:1`, square, dashed) |
| **Chart: Organizer Payable** | `#D97706` (`3.19:1`) | **`#B45309`** (`5.02:1`, diamond, dotted) | **`#F5A524`** (`8.64:1`, diamond, dotted) |
| **Chart: Total GMV** | `#28332B` / `#E5EAE6` | **`#18201A`** (`16.66:1`, no marker, thick solid) | **`#F1F4F1`** (`15.91:1`, no marker, thick solid) |

### Spacing Scale Rename (F7)
`--space-xs (4)` → `--space-1` · `--space-sm (8)` → `--space-2` · `--space-3 (12)` → `--space-3` · `--space-md (16)` → `--space-4` · *(New)* `--space-5 (20)` · `--space-lg (24)` → `--space-6` · `--space-xl (32)` → `--space-8` · `--space-2xl (48)` → `--space-12`.

---

## 6. Conflicts & Gaps Flagged During T0 (Per Precedence Rules)

1. **Dark `--control-border` (`#5E6A61`) on `--bg-raised` (`#1F2620`):** Programmatic WCAG check shows `#5E6A61` achieves `3.11:1` on `--bg-surface` (`#151A16`), **but drops to `2.74:1` (`< 3:1`) on `--bg-raised` (`#1F2620`)**. Fix proposed for T1: keep `--control-border: #5E6A61` for base surfaces and introduce `--control-border-raised: #667369` (`3.11:1` on `#1F2620` and `3.54:1` on `#151A16`) for controls inside drawers/popovers, documenting both explicitly.
2. **Missing Ticketwale PDFs & Existing App Repo:** `Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, `Ticket.pdf`, and existing source code are not in this workspace yet. Therefore, any official brand **yellow** accent mentioned in Task 01 prose cannot be verified from brand assets and is kept separate from UI tokens (amber/yellow remains strictly scoped to `Pending Verification` and `Organizer Payable` chart tokens).
3. **Out-of-Scope File Reference:** `docs/pages/01-main-dashboard.md` still mentions pre-audit hexes (`#F5F7F3`, `#A3D934`, `#E4E8E0`). Per the T0–T9 Scope Restriction ("Do not start implementing the Super Admin Dashboard"), that page spec is left untouched and logged for update when Dashboard design begins.
