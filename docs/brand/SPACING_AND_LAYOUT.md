# Ticketwale Design System — Spacing & Layout System

## 1. 4px Modular Spacing Grid
Ticketwale is designed on a consistent 4px modular spacing scale:

| Token | Pixels | Rem (16px base) | Primary Usage |
|---|---|---|---|
| `space-1` | `4px` | 0.25rem | Minimum gaps, compact badge padding |
| `space-2` | `8px` | 0.5rem | Icon-to-text spacing, input vertical padding |
| `space-3` | `12px` | 0.75rem | Section heading bottom gap, compact card padding |
| `space-4` | `16px` | 1.0rem | Common component-to-component gutter, card padding |
| `space-5` | `20px` | 1.25rem | Navigation group separation, table horizontal padding |
| `space-6` | `24px` | 1.5rem | Major content group separation, dialog padding |
| `space-8` | `32px` | 2.0rem | Page section breaks and card header spacing |
| `space-10` | `40px` | 2.5rem | Hero KPI row gaps |
| `space-12` | `48px` | 3.0rem | Standard interactive row height (navigation slots) |
| `space-16` | `64px` | 4.0rem | Expanded viewport padding and major layout divides |

---

## 2. Layout Principles & Alignment
- **Gutter Continuity:** Standard desktop content container uses 24px–32px gutters (`p-6` to `p-8`).
- **Consistent Elevation:** Low ambient shadows only when necessary; rely on subtle 1px borders (`#E0E4DF`) and tonal contrast (`#FFFFFF` surface on `#F4F5F3` canvas).
- **Zero Accidental Overflow:** Tables, cards, and modal sheets must prevent horizontal overflow.
- **Form Compactness:** Form rows use 16px vertical gap with persistent 14px labels and clear validation helper text.

---

## 3. Sidebar Navigation Rhythm (Approved v3.0 Specification)

The Ticketwale sidebar navigation uses a specialized compact rhythm that takes precedence over generic layout spacing:

| Specification Parameter | Value | Notes |
|---|---|---|
| **Expanded Sidebar Width** | `248px` | Desktop expanded navigation (`min-[1180px]`) |
| **Compact Rail Width** | `76px` | Tablet / compact rail (`900px–1179px`) |
| **Navigation Slot Pitch** | `48px` | Center-to-center slot pitch across all items |
| **Active Ticket Visible Height** | `44px` | Vertically centered with 2px top and bottom margins |
| **Interactive Click Target** | `48px` minimum | Inactive items have 48px hit area with 10px icon-to-label gap |
| **Left Inset** | `12px` (`8px` in rail) | Distance from sidebar edge to ticket body |
| **Left Corner Radius** | `16px` (`12px` in rail) | Top-left and bottom-left corner curvature |
| **Left Notch Radius** | `11px` (`8px` in rail) | Semicircular cutout centered at `midY = 24px` |
| **Right Punches Radius** | `9px` (`6px` in rail) | Semicircular cutouts on top and bottom ticket edges |
| **Perforation Line** | `22px` inset | Dashed seam (`1.5px` stroke, `4px` dash, `6px` gap in `#141715`) |
| **Right Edge Attachment** | `0px` boundary | Connects flush to `#F4F5F3` dashboard canvas with no border or gap |
| **Group Separation** | `20px` | Distance between Workspace group and Account group |
| **Heading Bottom Gap** | `12px` | Distance from group heading to first navigation slot |

---

## 4. Responsive Breakpoints

| Viewport Width | Navigation Mode | Container Layout |
|---|---|---|
| **Below 900px** | Mobile Bottom Nav (`72px`) + Slide-in Drawer | Single-column stacked cards, bottom navigation fixed |
| **900px – 1179px** | Compact Rail (`76px`) | Multi-column grid, compact sidebar rail with tooltips |
| **1180px and above** | Expanded Sidebar (`248px`) | Full dashboard layout with expanded labels |
