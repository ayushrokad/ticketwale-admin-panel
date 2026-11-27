# Ticketwale — Project Working Memory & Architecture Rules

> **Source of truth**: User-provided Ticketwale product specification (`Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf` summary) and the 14 Figma screen sheets.
> **Detailed screen-by-screen flows**: See [docs/ticketwale-flows.md](docs/ticketwale-flows.md).
> **Web dashboard architecture & UI brief**: See [docs/web-dashboard-brief.md](docs/web-dashboard-brief.md).

## 1. Product Identity & Surface Separation

Ticketwale is a **role-based event management, ticket allocation, and venue-entry operations platform**.

- **Unified System**: The management app is **one operational system** governed by role permissions—not four unrelated dashboards.
- **Two Separate Product Surfaces** (never conflate them):
  1. **Organizer / Admin Management App** *(primary scope here)*: Event lifecycle, zones/categories, team hierarchy, ticket inventory, analytics, free-ticket allocation, and QR entry scanning.
  2. **Customer-Facing Ticketwale App** *(separate surface)*: Home, City Selection, Events, Sports, Search, Event Details, Zone Selection, Ticket Selection, Payment, Booking Confirmation, My Tickets, Profile, Notifications, and Ticket Transfer.

## 2. Role Hierarchy & Capabilities Matrix

1. **Organizer** — Owns organization setup and the full event lifecycle.
2. **Admin** — Manages event operations and subordinate accounts (`Sub Admin`, `Gate Staff`).
3. **Sub Admin** — Coordinates gate operations, manages `Gate Staff`, and validates tickets.
4. **Gate Staff** — Scans attendee QR tickets and confirms venue entry.

| Module | Organizer | Admin | Sub Admin | Gate Staff |
| :--- | :---: | :---: | :---: | :---: |
| Dashboard | Yes | Yes | Yes | Yes |
| Organization setup | Yes | — | — | — |
| Create event | Yes | — | — | — |
| Manage events | Yes | Yes | — | — |
| Zones and categories | Yes | Yes | — | — |
| Tickets | Yes | Yes | — | — |
| Analytics | Yes | Hidden | — | — |
| Manage members | Yes | Yes | Yes | — |
| Assign gate staff | Yes | Yes | — | — |
| Free ticket allocation | Yes | Yes | History / return | — |
| Scanner | — | — | Yes | Yes |
| Scan history | — | — | Yes | Yes |
| Profile / settings | Yes | Yes | Yes | Yes |

## 3. Critical Business Rules

- **Events & Publishing**:
  - Publishing an event requires **at least one zone**.
  - Event deletion is **Organizer-only** and requires the event to have **no zones**.
  - Event editing is hidden and zone creation is disabled **after booking starts**.
- **Zones & Categories**:
  - Zone booking dates automatically **inherit** the event's booking window.
  - Zone capacity must align with valid ticket category quantities.
- **Team & Gate Staff Assignment**:
  - Account creation scope: Organizer (`Admin`, `Sub Admin`, `Gate Staff`), Admin (`Sub Admin`, `Gate Staff`), Sub Admin (`Gate Staff` only).
  - Account deletion in Team requires **password confirmation**; always refresh lists after mutations.
  - Gate Staff ↔ Event assignment works bidirectionally (from Event Details and from Member Details); prevent duplicate assignments and remove via the assignment record.
- **Tickets & Free-Ticket Allocation**:
  - Never expose sensitive payment details or internal identifiers on ticket views.
  - Allocation flow: `Organizer → Admin / Sub Admin`; `Admin → Sub Admin`; `Sub Admin → returns unused`; `Organizer` can revert allocations.
- **Pending / Local-Only API Boundaries (Strict Guardrails)**:
  - **QR Scanner**: Currently reads raw QR payload only; the backend validation API is pending. **Never show a ticket as successfully validated without backend confirmation, and never fabricate successful API responses for unfinished features.**
  - **Free-Ticket Allocation History**: Currently stored locally, not synchronized across devices.

## 4. UI & Implementation Principles

- **Visual Style**: Light grey background, white rounded cards, lime-green primary CTAs/accents/role pills, bold italic uppercase screen headings, dark toggle pills.
- **Role-Aware UX**: Enforce strict role-specific dashboards and navigation; never render unauthorized routes or actions.
- **States & Resilience**: Mobile-first responsive layouts (tablet/desktop adaptable); implement loading, empty, error, offline, and success states consistently.
- **Safety & Mutations**: Confirmation prompts for destructive actions, client/form validation, visible backend error messages, state preservation, and list/data refresh after successful mutations.
