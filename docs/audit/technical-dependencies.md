# Technical & Business Dependencies (`technical-dependencies.md`)

**Milestone:** 1 — Project Audit and Discovery  
**Status:** Blocking Items Identified for Review Before Milestone 3–5

---

## 1. Missing Source Materials & Repository Access
1. **Existing Source Codebase:** Confirm whether an existing Ticketwale frontend/backend repository will be linked/opened here or if Super Admin starts as a new standalone repository.
2. **Missing Reference PDFs:** `Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf`, and `Ticket.pdf` are needed in the workspace to verify:
   - Exact existing screen flows, field names, and permission matrices.
   - Official Ticketwale logo SVG/PNG and brand **yellow** accent color.

## 2. Product & Architecture Decisions Status
1. **Approval Model (`C1` — Resolved):** Confirmed **None** (no mandatory manual approval queues for organizations or events).
2. **Financial Model (`C2` — Resolved):** Confirmed **Hybrid** (Platform Collection Model A + Organizer Collection Model B, configurable per org/event). **Still Pending Business Rules:** Commission rates, service fee structures, tax treatment, refund/payout policy rules, and LTV/active/retention customer formulas.
3. **Module Scope (`C3` — Resolved):** Adopted **20-Module Inventory** (Master Plan Section 8).
4. **Target Framework & Hosting Setup (Section 11 — Open Gate):** Confirm frontend framework (e.g., Next.js / React + TS) and hosting provider/domain strategy so deployment and preview URL setup run **simultaneously with Milestone 4 Application Shell implementation**.

## 3. Typography & Font Loading Dependencies (Section 2)
- **`Google Sans Flex` Loading:** Verified available under `SIL OFL-1.1` (`wght 400..700` + `tnum`).
- **Offline / Production Risk:** In sandboxed/offline environments, `fonts.googleapis.com` cannot resolve; production builds must bundle `@fontsource-variable/google-sans-flex` (`woff2`) locally with `font-display: swap` and system-sans fallback metrics to guarantee zero layout shift (`CLS = 0`).

## 4. Backend Contract Dependencies
- Payment Verification endpoint, Orders API, Ticket Details API, Scanner History API, Notifications API, Refund Gateway contract, Transfer contract, and Server-Side RBAC enforcement (`resource + action + scope`).
