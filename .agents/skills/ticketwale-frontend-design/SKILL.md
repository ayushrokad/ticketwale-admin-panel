---
name: ticketwale-frontend-design
description: >-
  Use this skill whenever designing, auditing, reviewing, or modifying UI screens,
  layouts, navigation, visual tokens, or shared components in the Ticketwale Admin Panel
  so every role workflow stays visually cohesive, accessible, functional, and aligned
  with Ticketwale brand and API boundaries.
---

# Ticketwale Frontend Design

Apply this skill when working on any screen, layout, dialog, form, chart, or visual primitive inside the Ticketwale Admin Panel (`Organizer`, `Admin`, `Sub Admin`, `Gate Staff` operations portal).

Before editing code, consult the verified project references:
- [Design Tokens & Components](./references/design-tokens-and-components.md)
- [Routes, Roles & API Boundaries](./references/routes-and-permissions.md)

---

## 1. Core Identity & Non-Negotiable Boundaries

- **Product**: Operational event-ticketing, free-ticket allocation, and venue check-in platform (*Refined Operational Energy*).
- **Two Separate Products**: This repository is strictly the **Operations / Admin Panel**. Never introduce customer booking app flows (discovery, seat/cart checkout, payment gateway, My Tickets transfer) from `Ticketwale_Screen_Wise_Module_Documentation.pdf`.
- **Brand Anchors**: Preserve the `#141715` Graphite sidebar shell, the **v3.0 SVG Ticket Navigation Chip** (`AppSidebar.tsx`, `TicketNavChip.tsx`, `48px` slot pitch), warm neutral canvas (`#F4F5F3`), `#FFFFFF` structured cards, Title Case Google Sans typography (`tabular-nums` for numbers), and Electric Lime (`#DFFF64`) reserved for the primary CTA per view.
- **Strict API Honesty**: Never simulate backend validation or invent endpoints. Raw-payload scanner/manual lookups stay `SERVICE_UNAVAILABLE` until `VITE_API_BASE_URL` responds cleanly.

---

## 2. Visual Philosophy — Anti-Repetition & Restraint

Never repeat the generic stack *"Title + Subtitle + 4 Equal KPI Cards + One White Container + Generic Table"*. Match each screen's architecture to the operator's real task:

| Area | Task Focus & Distinct Layout Composition |
| :--- | :--- |
| **Role Dashboards** | **Organizer**: Financial/sales trend or sell-through pulse + Draft Launch Readiness queue + recent events.<br>**Admin**: Active operations overview, recent orders/tickets feed, and quick staff access (no Analytics/Event Create).<br>**Sub Admin**: High-priority Gate Scanner launch card, assigned shift overview, Gate Staff snapshot.<br>**Gate Staff**: One-tap door Scanner console trigger, assigned venue gate schedule, live shift scan log. |
| **Organization** | Business identity crest + editable contact/policy profile, real file logo uploader (`uploadLogo`), verification status, and explicit unsaved-changes actions. |
| **Events & Details** | Artwork-led visual cards with live sell-through meters (`Events`). **Event Details**: Cover hero + Launch Readiness Checklist (while Draft) + asymmetric overview vs zones/staff/location rail. |
| **Zones & Categories** | Visual capacity distribution + tier pricing/availability breakdowns, inherited booking-window callout, locked toggles once booking starts, and negative-availability anomaly alerts without hiding negative numbers. |
| **Team & Assignments** | Scoped role hierarchy tabs (`Organizer` -> Admin/Sub Admin/Gate Staff; `Admin` -> Sub Admin/Gate Staff; `Sub Admin` -> Gate Staff only), bidirectional staff assignment sheet, inline password/delete confirmations. |
| **Tickets & Orders** | **Tickets** (`/tickets`, `/tickets/:ticketId`): Pass-holder inventory and two-part physical ticket stub detail view (masked payment internals).<br>**Orders** (`/orders`, `/orders/:orderId`): Order reconciliation ledger and itemized financial receipt breakdown linking to associated passes. |
| **Analytics** | Organizer-only multi-tier analytical workspace: macro financial strip + proportional event sell-through bars + live `/organizer/analytics` & `/organizer/analyticsEvent/:id` drilldown cards (zero fabricated metrics). |
| **Free Tickets** | Quota balance header + local-only sync disclosure + issuance workspace enforcing zone capacity deduction + role-scoped allocation/return/revert ledger. |
| **Scanner & Gate** | High-contrast dark `#141715` gate HUD (`/scanner`) built for mobile venue lighting, `>= 48px` Flash/Flip/Manual dock buttons, safe stream lifecycle handling, and non-deceptive verification outcome sheet. |
| **Scan History** | Audit log with timezone-aligned local filters (`VALID`, `ALREADY_USED`, `WRONG_EVENT`, `EXPIRED`, `REJECTED`), clear empty vs `SERVICE_UNAVAILABLE` states, and mobile cards. |
| **Notifications & Account** | Scoped inbox with empty vs offline clarity (`/notifications`); focused identity, password, device-local alert preference, and security controls (`/profile`, `/settings`). |

**Avoid AI Slop**: Reject purple/neon gradients, decorative glow blurs, gratuitous drop shadows, emoji-laden badges, identical KPI rows where a proportion bar or checklist fits better, and uppercase italic display headings.

---

## 3. Workflow Checklist (Read -> Plan -> Critique -> Verify)

Execute every UI change in controlled steps:

1. **Reconnaissance**: Read the target page in `src/pages/`, its API calls in `src/context/AppSessionContext.tsx` and `src/services/ticketwaleApi.ts`, permission guards in `src/lib/permissions.ts`, and any shared UI primitives used.
2. **Design Brief Before Coding**: State the primary user/task, information hierarchy, desktop vs mobile layout, functional interactive controls, and states affected.
3. **Functional Rules**: Every button, search input, filter tab, sort, pagination control, file upload, modal close/reset, and retry trigger must run real working logic.
4. **13-State Audit**: Check `Loading`, `Loaded`, `Empty`, `Search-Empty`, `Validation Error`, `API Error`, `Offline`, `Retry`, `Saving`, `Success`, `Permission Denied`, `Long Text / Large Dataset`, and `Responsive`.
5. **Responsive & Accessibility Matrix**: Design for **`360 × 800`**, **`393 × 852`**, **`768 × 1024`**, and **`1440 × 1024`**:
   - Replace dense horizontal desktop tables on mobile with scannable card layouts (never shrink tables until cells wrap unreadably).
   - Verify keyboard focus rings (`focus-visible:ring-2`), accessible labels/aria attributes, high text contrast, `>= 44px`/`48px` venue touch targets, and reduced motion compliance.
6. **Post-Edit Verification & Critique**:
   - After your final edit, run `npm run typecheck`, affected tests (`node --experimental-strip-types --test ...`), and `npm run build`.
   - Inspect rendered screens in headless/live browser across desktop and mobile viewports when tools exist, checking for clipped text, overlapping drawers, or horizontal overflow.
   - Report observed command outputs, exact modified files, screenshots (if taken), unverified states, and an evidence-backed `VERDICT: PASS | FAIL`.
