# Design Tokens Reference (`design-tokens.md`)

**Source File:** [tokens.css](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/tokens.css)  
**Audit Reconciliation:** [token-inventory.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/token-inventory.md)

---

## 1. Three-Layer Token Hierarchy (T1)
1. **Layer 1 — Primitives (`--primitive-*`):** Raw hex scales, numeric spacing values, radii, font stacks, and motion timings. **Never referenced directly by components.**
2. **Layer 2 — Semantic Tokens:** Purpose-bound tokens (`--bg-canvas`, `--bg-surface`, `--bg-raised`, `--separator`, `--control-border`, `--control-border-raised`, `--text-primary/secondary/tertiary`, `--accent-fill/on-fill/text`, `--neutral-fill/on-fill`, `--destructive-*`, `--focus-ring`, `--status-*`, `--chart-*`) with full overrides for `[data-theme="dark"]`, `@media (prefers-contrast: more)`, `@media (pointer: coarse)`, and `@media (prefers-reduced-motion: reduce)`.
3. **Layer 3 — Component Aliases:** Component-scoped variables (`--card-*`, `--raised-*`, `--btn-*`, `--input-*`) referencing Layer 2 semantic tokens only.

---

## 2. Core Surface, Text & Interactive Tokens

| Token | Light | Dark | Ratio / Rule |
| :--- | :---: | :---: | :--- |
| `--bg-canvas` | `#F2F4F3` | `#0B0E0C` | Page background (`1.10:1` step to surface) |
| `--bg-surface` | `#FFFFFF` | `#151A16` | Default card & table surface (no border by default) |
| `--bg-raised` | `#FFFFFF` + shadow | `#1F2620` + top inner highlight | Popovers & drawers (`1.14:1` dark step) |
| `--separator` | `#D9DEDB` | `#2A332C` | Row and section dividers only |
| `--control-border` | `#8B968E` (`3.07:1`) | `#5E6A61` (`3.11:1` on surface) | Inputs, checkboxes, outline buttons |
| `--control-border-raised` | `#8B968E` (`3.07:1`) | `#667369` (`3.11:1` on raised) | Controls inside `.surface-raised` |
| `--text-primary` | `#18201A` (`16.66:1`) | `#F1F4F1` (`15.91:1`) | Headings & primary data |
| `--text-secondary` | `#4F5B52` (`7.12:1`) | `#A7B3A9` (`8.11:1`) | Subtitles, labels, table headers |
| `--text-tertiary` | `#66726A` (`5.02:1`) | `#8A978D` (`5.79:1`) | Axis text & muted metadata (`>= 4.55:1` on canvas) |
| `--accent-fill` | `#A5C94B` | `#A5C94B` | Option B Primary CTA background (1 per view) |
| `--accent-on-fill` | `#18201A` (`8.77:1`) | `#18201A` (`8.77:1`) | Ink on `--accent-fill` (`10.33:1` hover, `7.28:1` pressed) |
| `--accent-text` | `#3F540F` (`8.45:1`) | `#B9DB6A` (`11.25:1`) | Interactive text links & positive accent copy |
| `--neutral-fill` | `#28332B` (`13.14:1` w/ `#FFFFFF`) | `#E5EAE6` (`13.68:1` w/ `#18201A`) | Charcoal secondary filled action |
| `--destructive-fill` | `#B42318` (`6.57:1` w/ `#FFFFFF`) | `#DC2626` (`4.83:1` w/ `#FFFFFF`) | Destructive CTA fill |
| `--focus-ring` | `#1D4ED8` (`6.70:1`) | `#8DB4FF` (`8.48:1`) | `2px solid` with `2px` offset (`:focus-visible`) |

*(Retired token: `--brand-vivid` `#A3D934` permanently removed from UI per F3.)*
