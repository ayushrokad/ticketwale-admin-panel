# TICKETWALE
## Brand Identity & Digital Product Design Guidelines
**Version:** 1.0  
**Status:** Canonical foundation for product-wide adoption  
**Brand Direction:** Refined Operational Energy  
**Product Category:** Event Ticketing & Event Operations Platform  

---

## 01. Brand Foundation

### Brand Positioning
Ticketwale is a unified event ticketing, ticket allocation, and venue-entry operations platform connecting event organizers, administrators, gate staff, and attendees.

The visual identity communicates:
- **Trust and Operational Reliability:** Dependable under high-throughput venue gates.
- **Speed and Efficiency:** Instant feedback, zero cognitive overhead.
- **Event Energy and Excitement:** Fresh lime accents balanced by structured graphite surfaces.
- **Professional Management Capabilities:** Granular role-based governance.
- **Simplicity Across Complex Workflows:** Full-page focused creation spaces and clear navigation.

### Brand Personality

| Attribute | Interface Expression |
|---|---|
| **Confident** | High-contrast dark graphite (`#141715`) shell and clean warm-canvas (`#F4F5F3`) background. |
| **Playful** | Signature ticket-shaped connected navigation chip with perforations and circular cutouts. |
| **Professional** | 48px navigation rhythm, restrained borders, and clear information hierarchy. |
| **Modern** | Google Sans typography stack and hardware-accelerated 280ms vector transitions. |
| **Approachable** | Direct human microcopy and visible backend error/success notifications. |

### Design Philosophy: *Refined Operational Energy*
Ticketwale avoids generic enterprise admin styling. It combines a disciplined graphite structure with electric lime highlights and physical ticket-inspired interactions. Decorative visual noise is omitted in favor of clear operational utility.

---

## 02. Brand Identity & Logo

### Primary Logo & Brand Mark
- Always use the official Ticketwale brand vector and raster assets stored in `assets/brand/` and `src/assets/`.
- Never reconstruct the logo using arbitrary text.

### Sidebar Brand Header Rules
1. The sidebar header displays:
   - **Official Ticketwale Brand Mark** (Curved folded admission ticket with dashed line).
   - **Official Ticketwale Wordmark**.
2. **No Subtitle Clutter**: The text "Ticketwale Operations" is removed from the sidebar brand lockup.
3. **Workspace Segregation**: Organization and role identities are communicated via the application header breadcrumb and account dropdown, never repeated under the brand logo.

---

## 03. Core Color System

### Brand Palette

| Token | Hex Value | Primary Purpose |
|---|---|---|
| **Graphite** | `#141715` | Primary dark shell, expanded sidebar, and rail |
| **Graphite Elevated** | `#202522` | Popovers, tooltips, and elevated dark containers |
| **Graphite Hover** | `#292F2B` | Interactive hover states on dark surfaces |
| **Canvas** | `#F4F5F3` | Main dashboard canvas and active ticket chip background |
| **Surface** | `#FFFFFF` | Standard cards, tables, forms, and dialogs |
| **Surface Soft** | `#EBEEEA` | Secondary badge containers and subtle table headers |
| **Border** | `#E0E4DF` | Standard card and input boundaries |
| **Border Subtle** | `#E9ECE8` | Internal dividers and table row separators |
| **Electric Lime** | `#DFFF64` | Primary CTAs and focal interactions |
| **Olive Accent** | `#A8C000` | Active navigation icons on dark graphite |
| **Deep Olive** | `#2D3600` | Secondary brand identity |
| **Accessible Olive** | `#556600` | Text and icons on light canvas surfaces |

### Operational Feedback Palette

| Feedback State | Fill Token | Background Token |
|---|---|---|
| **Success** | `#15803D` | `#ECFDF3` |
| **Warning** | `#B45309` | `#FFFAEB` |
| **Error** | `#DC2626` | `#FEF2F2` |
| **Information** | `#2563EB` | `#EFF6FF` |

### Visual Balance: 70 / 20 / 10 Rule
- **70% Neutral Surfaces**: Canvas (`#F4F5F3`) and white cards (`#FFFFFF`).
- **20% Structural Dark Surfaces**: Graphite (`#141715`) shell, sidebar, and headers.
- **10% Accent & Semantics**: Electric lime (`#DFFF64`), active olive (`#A8C000`), and status feedback.

---

## 04. Typography System

### Font Stack
```css
font-family: 'Google Sans', 'Google Sans Flex', Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
```

### Scale & Hierarchy

| Role | Size | Weight | Line Height |
|---|---|---|---|
| **Display** | 36px | 700 | 44px |
| **Page Heading** | 28px | 700 | 36px |
| **Section Heading** | 20px | 600 | 28px |
| **Card Heading** | 16px | 600 | 24px |
| **Body Large** | 16px | 400 | 24px |
| **Body Default** | 14px | 400 | 20px |
| **Navigation** | 14px | 500–600 | 20px |
| **Table Content** | 13px | 400–500 | 20px |
| **Supporting** | 12px | 400 | 16px |
| **Metadata / Overline** | 10–11px | 600 | 14px |

---

## 05. Spacing & Navigation Rhythm (Sidebar v3.0)

### 4px Modular Scale
- `space-1` (4px), `space-2` (8px), `space-3` (12px), `space-4` (16px), `space-5` (20px), `space-6` (24px), `space-8` (32px), `space-12` (48px), `space-16` (64px).

### Ticket Navigation Chip Geometry v3.0
- **Navigation Slot Pitch**: `48px`.
- **Visible Ticket Height**: `44px` (centered vertically with 2px top and bottom margins).
- **Interactive Click Area**: Full `48px` minimum.
- **Left Inset**: `12px` (`8px` in rail).
- **Left Corner Radius**: `16px` (`12px` in rail).
- **Left Semicircular Punch**: `11px` radius (`8px` in rail), centered at `midY = 24px`.
- **Right Circular Punches**: `9px` radius (`6px` in rail), flush with top and bottom edges.
- **Perforation Inset**: `22px` from flush right edge, `1.5px` stroke, `4px` dash, `6px` gap in `#141715`.
- **Flush Attachment**: Extends to sidebar boundary (`w + 1px`) meeting the `#F4F5F3` canvas with zero border or drop shadow.
- **Group Separation**: `20px` between Workspace and Account groups; `12px` heading bottom gap.

---

## 06. Motion & Animation
- **Navigation Translation**: `280ms cubic-bezier(0.4, 0, 0.2, 1)`.
- **Unit Motion**: Left notch, right punches, and perforation dashed line move together as one rigid vector unit.
- **Accessibility**: Automatically falls back to instantaneous transition when `prefers-reduced-motion` is active.
- **Dashboard Stability**: Main content canvas remains stationary while navigation transforms.

---

## 07. Responsive Architecture
- **Desktop (>= 1180px)**: Expanded sidebar (`248px`).
- **Tablet / Rail (900–1179px)**: Compact navigation rail (`76px`) with tooltips.
- **Mobile (< 900px)**: Dedicated `72px` graphite bottom navigation and slide-in drawer.

---

## 08. Accessibility (WCAG 2.2 AA)
- Normal text contrast >= 4.5:1 against respective backgrounds.
- Large text and graphical controls contrast >= 3.0:1.
- Visible focus rings (`focus-visible:ring-2 focus-visible:ring-white/40`).
- Minimum touch target >= 48px across all mobile controls.
- Status is never communicated by color alone (always paired with iconography or text labels).
