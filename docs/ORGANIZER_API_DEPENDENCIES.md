# Organizer Data Completeness & API Dependencies

## 1. Local Dev Preview Data Separation (`organizerDevFixtures.ts`)
- Activated **only** when `import.meta.env.DEV && !import.meta.env.VITEST && token?.startsWith('dev-local-')` and `VITE_ORGANIZER_API_BASE_URL` is unset.
- Shares one in-memory dev dataset across Dashboard, Organization, Events, Zones, Team Members, Staff Assignments, Analytics, and Tickets so mutations update dependent modules immediately.
- Never bundled into production or active when connected to a real backend JWT.

## 2. Pending / Partial Backend Endpoints
- **Orders (`/organizer/orders`):** Backend orders listing/refund endpoint is pending; UI renders honest unavailable notice.
- **Notifications (`/organizer/notifications`):** Push/list/read-state endpoint pending; UI renders honest empty notice.
- **Scanner Check-in (`/organizer/scanner`):** QR / manual verification submission endpoint pending; UI prevents fake entry confirmation.
- **Ticket Detail (`/organizer/tickets`):** Extended receipt/QR endpoint pending beyond `GET /organizer/allticket`.
