# Ticketwale Design System — Color System

## Brand Identity: Refined Operational Energy
The color system creates a high-contrast, confident, and clutter-free interface tailored for operational event workflows.

---

## 1. Primary Palette Tokens

| Token | CSS Variable | Hex | Description |
|---|---|---|---|
| **Graphite** | `--tw-color-graphite` | `#141715` | Structural shell, sidebar, mobile navigation, and dark text. |
| **Graphite Elevated** | `--tw-color-graphite-elevated` | `#202522` | Dark popovers, floating menus, and dropdowns. |
| **Graphite Hover** | `--tw-color-graphite-hover` | `#292F2B` | Hover background on dark interactive elements. |
| **Canvas** | `--tw-color-canvas` | `#F4F5F3` | Main dashboard page background and active ticket chip background. |
| **Surface** | `--tw-color-surface` | `#FFFFFF` | Primary white cards, tables, modals, and sheets. |
| **Surface Soft** | `--tw-color-surface-soft` | `#EBEEEA` | Secondary badge containers and subtle table headers. |
| **Border** | `--tw-color-border` | `#E0E4DF` | Standard boundary for cards, inputs, and dividers. |
| **Border Subtle** | `--tw-color-border-subtle` | `#E9ECE8` | Internal dividers and table row separators. |

---

## 2. Brand Accents

| Accent Token | Hex | Accessibility Rule | Purpose |
|---|---|---|---|
| **Electric Lime** | `#DFFF64` | Contrast against dark graphite is > 14:1. **Never use as text on white canvas.** | Primary CTA button background and focal highlights. |
| **Olive Accent** | `#A8C000` | Contrast against `#141715` is > 7:1. | Active navigation icons on dark graphite sidebar. |
| **Deep Olive** | `#2D3600` | Secondary brand identity tone. | Subtle brand details and secondary badges. |
| **Accessible Olive** | `#556600` | Contrast against `#F4F5F3` is > 4.6:1 (passes WCAG AA for normal text). | Status badges, icons, and text on light surfaces. |

---

## 3. Operational Feedback Palette

| State | Fill Token | Background Token | Usage |
|---|---|---|---|
| **Success** | `#15803D` | `#ECFDF3` | Completed ticket validation, published events, active gates. |
| **Warning** | `#B45309` | `#FFFAEB` | Low ticket inventory, approaching booking lock, pending staff invites. |
| **Error / Destructive** | `#DC2626` | `#FEF2F2` | Invalid QR scan, revoked permissions, delete confirmations. |
| **Information** | `#2563EB` | `#EFF6FF` | System notices, audit logs, guidance banners. |

---

## 4. Visual Balance Guideline (70 / 20 / 10)
- **70% Neutral Surfaces**: Canvas (`#F4F5F3`) and white cards (`#FFFFFF`).
- **20% Structural Dark Surfaces**: Graphite (`#141715`) shell, sidebar, and headers.
- **10% Accent & Semantics**: Electric lime (`#DFFF64`), active olive (`#A8C000`), and status feedback.
