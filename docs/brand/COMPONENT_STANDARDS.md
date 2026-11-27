# Ticketwale Design System — Component Standards

## 1. Action Buttons

### Primary Button
- **Background:** Electric Lime (`#DFFF64`).
- **Text:** Dark Graphite (`#141715`), font-semibold, 14px.
- **Hover:** Darkens slightly to `#CEEF54`.
- **Height:** 40px–44px desktop, 48px mobile touch target.
- **Radius:** 10px–12px (`radius-md`).
- **Focus:** 2px focus ring (`focus-visible:ring-2 focus-visible:ring-tw-charcoal`).
- **Rule:** Reserved for the single primary action per view (e.g., `Create Event`, `Publish Event`, `Confirm Allocation`).

### Secondary Button
- **Background:** Pure White (`#FFFFFF`) or Soft Surface (`#EBEEEA`).
- **Border:** 1px Subtle Border (`#E0E4DF`).
- **Text:** Dark Graphite (`#11181C`).
- **Hover:** Canvas neutral background (`#F4F5F3`).

### Destructive Button
- **Background:** Red 50 (`#FEF2F2`) with red text (`#DC2626`) for secondary destructive; solid Red 600 (`#DC2626`) with white text for final confirmations.
- **Rule:** Must always require explicit confirmation dialog (e.g., account deletion, event deletion).

---

## 2. Card Containers
- **Background:** Pure White (`#FFFFFF`).
- **Border:** 1px Border (`#E0E4DF`).
- **Radius:** 12px–16px (`radius-md` to `radius-lg`).
- **Padding:** 16px–24px internal padding.
- **Elevation:** Low ambient shadow (`shadow-sm`) only when useful; avoid high drop-shadows or dark blur halos.

---

## 3. Form Inputs
- **Height:** 40px–44px standard input height.
- **Border:** 1px Neutral Border (`#E0E4DF`), darkens to `#CBD0C5` on hover.
- **Focus:** 2px charcoal ring (`ring-2 ring-tw-charcoal`).
- **Labels:** Persistent 14px text above input with 6px–8px gap.
- **Validation:** Clear red text (`#DC2626`) and border highlighting when invalid.

---

## 4. Tables & Data Grids
- **Header:** Sticky or fixed header with uppercase 11px metadata typography (`#5A625E`) and subtle border bottom.
- **Row Height:** 48px–56px standard row height.
- **Dividers:** 1px subtle divider (`#E9ECE8`) between rows.
- **Hover State:** Row background `#F9FAF8` on hover.
- **Tabular Figures:** Always apply `tabular-nums` to quantities, revenue, and percentages.
- **Contextual Actions:** Keep row action buttons clean and secondary.

---

## 5. Status Badges

| Status Pill | Background | Text | Icon | Meaning |
|---|---|---|---|---|
| **Published** | `#ECFDF3` | `#15803D` | Dot / Check | Active live event on sales channel |
| **Draft** | `#F3F4F6` | `#4B5563` | FileText | Unpublished draft configuration |
| **Completed** | `#EFF6FF` | `#1D4ED8` | Clock | Past concluded event |
| **Cancelled** | `#FEF2F2` | `#B91C1C` | AlertOctagon | Terminated event |
| **Role Pill** | `#ECF9D3` | `#2C4A04` | Shield | Role identification badge |

---

## 6. Signature Ticket Navigation Chip
- **Location:** Application sidebar ([AppSidebar.tsx](file:///h:/Ayush%20Work/Ticketwale%20v5/src/components/layout/AppSidebar.tsx)).
- **Geometry:** Custom SVG path rendering the `#F4F5F3` ticket silhouette with left inward semicircular notch, upper/lower circular punch cutouts, and dashed perforation line.
- **Exclusivity:** Only the active navigation item receives the ticket shape. Do not scatter ticket silhouettes across arbitrary cards or containers.
