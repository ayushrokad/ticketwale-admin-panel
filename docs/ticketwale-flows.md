# Ticketwale — Complete Product Flows & Screen Reference

This document captures the full working architecture, role-based workflows, business rules, and UI specifications extracted from the Ticketwale documentation (`Ticketwale_scaner_Figma_Screen_Specification.pdf`, `Ticketwale_Screen_Wise_Module_Documentation.pdf` summary) and the 14 Figma screen sheets.

---

## 1. Visual Design System & Common Patterns

- **Palette & Surfaces**:
  - Top dashboard header: Soft lime-green gradient/tint containing the Ticketwale yellow-green ticket mark, role title, and circular settings gear button.
  - Page canvas: Light neutral grey (`#F4F4F4`-style surface).
  - Cards & inputs: Crisp white rounded cards with subtle elevation/borders.
  - Primary actions & role badges: Lime green (`Create account`, `Create Zone`, `Save & Continue to Zones`, `Confirm Entry`, `Login securely`, `Change password`, `Compose deletion request`, role pills).
  - Active segmented toggles: Solid dark/black pill (`Single category` / `Multiple categories`).
  - Destructive / warning accents: Red text/icon for `Logout`.
- **Typography**:
  - Screen headers (`TEAM MEMBERS`, `ADD MEMBER`, `ANALYTICS`, `EVENTS`, `CREATE EVENT`, `CREATE ZONE`, `SETTINGS`, `CHANGE PASSWORD`, `REQUEST ACCOUNT DELETION`, `REQUEST REGISTRATION`, `WELCOME BACK`, `TICKET VERIFICATION`) use bold italic uppercase display styling.
- **Shared UX Rules**:
  - Mobile-first layout with responsive tablet/desktop adaptation.
  - Explicit loading, empty, error, offline, and success states.
  - Confirmation required for destructive actions.
  - Form validation + visible backend error surfacing.
  - Preserve screen state and refresh data after successful mutations.
  - Never display unauthorized actions/navigation or mock success for unfinished APIs.

---

## 2. Role-Based Dashboards

The landing dashboard dynamically adapts to the authenticated user's role:

### Organizer Dashboard
- **Header**: Ticket mark + `Organizer` + Settings gear.
- **Quick Actions (4 tiles)**: `Events`, `Analytics`, `Tickets`, `Team`.
- **Primary Banner Card**: `+ Create New Event` (*"Set up your event, zones and tickets."*).
- **KPI Grid (2×2)**:
  - `Revenue` (e.g., `₹14.82L`)
  - `Tickets sold`
  - `Active Events`
  - `Today's Check-ins`

### Admin Dashboard
- **Header**: Ticket mark + `Admin` + Settings gear.
- **Quick Actions (3 tiles)**: `Events`, `Tickets`, `Team`.
- **Excluded from Admin UI**: No `Analytics` tile and no `Create New Event` action card.
- **KPI Grid (2×2)**: `Revenue`, `Tickets sold`, `Active Events`, `Today's Check-ins`.

### Sub Admin Dashboard
- **Header**: Ticket mark + `Sub - Admin` + Settings gear.
- **Primary Highlight Card**: `Open scanner` (*"Scan a ticket QR code to verify entry."*) with lime-green border and green QR icon.
- **Secondary Row Card**: `Team` (with `>` chevron).
- **KPI Grid (2×2)**: `Checked in`, `Total Tickets`, `Pending`, `Invalid scans`.

### Gate Staff Dashboard
- **Header**: Ticket mark + `Gate Staff` + Settings gear.
- **Primary Highlight Card**: `Open scanner` (*"Scan a ticket QR code to verify entry."*).
- **Excluded**: No `Team` card.
- **KPI Grid (2×2)**: `Checked in`, `Total Tickets`, `Pending`, `Invalid scans`.

---

## 3. Organizer & Admin Event-Management Flow

### Step-by-Step Lifecycle
1. **Organization Setup (Organizer only, first-time login)**:
   - Login → organization lookup → create organization → upload logo → organization dashboard.
2. **Create Event (`CREATE EVENT`, Organizer only)**:
   - Triggered via `+ Create New Event` on Organizer dashboard.
   - **Basic Information**:
     - `Event images` (`Max 5 MB`): `Gallery image` (Landscape 16:9) and `Main image` (Portrait 4:5).
     - `Event name`
     - `Description`
     - `Event category` (dropdown)
   - **Event Schedule**:
     - `Event Starting Dates` (date picker)
     - `Event Ending Dates` (date picker)
     - `Booking starts from` (date picker)
     - `Booking ends on` (date picker)
   - **Venue Details**:
     - `Venue name`, `PIN code`, `City`, `State`, `Address`, `Location link (HTTPS)`
   - **Refund Policy**:
     - Radio selection: `Refundable` or `Non-refundable`
   - **CTA**: `Save & Continue to Zones`
3. **Create Zones & Ticket Categories (`CREATE ZONE`, Organizer & Admin where permitted)**:
   - **Zone Information**:
     - `Add Zone image` (Square image, Max 5 MB)
     - `Zone name`, `Zone description`, `Total capacity`
   - **Ticket Category Setup**:
     - Mode toggle: `Single category` | `Multiple categories`
     - In `Multiple categories` mode: `Add category +` button and collapsible accordions (`Ticket category 1`, `Ticket category 2`, etc.).
     - Fields per category:
       - `Category name`
       - `Ticket type` (dropdown, e.g., `Regular`)
       - `Ticket description`
       - `Price`
       - `Persons per ticket` (default `1`)
       - `Total quantity`
       - `Category status` (toggle switch)
     - Schedule notice: *"Booking period inherits the event's booking dates."*
   - **CTA**: `Create Zone`
4. **Events List (`EVENTS`, Organizer & Admin)**:
   - Search bar (`Search`).
   - Event cards displaying: thumbnail, status badge (`PUBLISHED`), title, category (e.g., `Sports`), date range, city/state, sales pill (`₹... Sales`), and zone count pill (`02 Zones`).
5. **Event Details**:
   - Hero banner image, title, category, description.
   - Quick-navigation tiles for Zones, Tickets, Staff assignment, Analytics (Organizer), Free Tickets, etc. per role permissions.
   - `Publish Event` toggle, schedule & venue metadata, `CAPACITY SUMMARY`, and Organizer-only delete event control.
6. **Event Zones & Zone Details (`Event zones` → `Zone Details`)**:
   - `Event zones`: Search bar, `+` add zone button (disabled after booking starts), zone cards with capacity and sold/available progress bars.
   - `Zone Details`: Zone banner image, `Capacity` / `Sold` / `Available` / `Hold` metrics, booking window & status, and `TICKET CATEGORIES` list with expandable cards showing price, persons per ticket, inventory progress bar, and category status.
7. **Publish Event**:
   - Draft without zones → add at least one zone → enable publishing → Public event.

### Event & Zone Business Rules
- Zone booking dates inherit the event booking window.
- Zone capacity must match valid ticket quantities.
- Event editing is hidden after booking starts.
- Zone creation is disabled after booking starts.
- Event deletion is **Organizer-only** in the current implementation and requires **no zones**.
- Publishing requires **at least one zone**.

---

## 4. Team & Member-Management Flows

Accessible by **Organizer**, **Admin**, and **Sub Admin** (via `Team` on dashboard).

### Role-Scoped Member Tabs & Creation Scope

| Logged-in Role | Visible Tabs on `TEAM MEMBERS` | Creatable Roles in `ADD MEMBER` |
| :--- | :--- | :--- |
| **Organizer** | `All`, `Admin`, `Sub-Admin`, `Gate Staff` | `Admin`, `Sub-admin`, `Gate Staff` |
| **Admin** | `All`, `Sub-Admin`, `Gate Staff` | `Sub-admin`, `Gate Staff` |
| **Sub Admin** | *(No tabs — `GATE STAFF` list only)* | *(No role selector — creates Gate Staff)* |

### Core Team Workflow
1. Open `TEAM MEMBERS` from dashboard.
2. Filter by role tab (Organizer/Admin) and/or use `Search` bar.
3. View grouped collapsible sections (`ADMINS`, `SUB - ADMINS`, `GATE STAFF`) with counts, circular initial avatars, name, and email.
4. Tap `+` to open `ADD MEMBER`:
   - Select `Member Role` (when applicable).
   - Enter `Full name`, `Email address`, `Phone number` (`+91` prefix).
   - `SET PASSWORD`: `Password` and `Confirm Password` (with visibility toggles).
   - Tap `Create account`.
5. Open Member Details from list row (`>`):
   - Change subordinate password (if authorized).
   - Assign/remove events for Gate Staff.
   - Delete account (requires **password confirmation**).
6. Refresh team list after every successful create/update/delete operation.

### Bidirectional Gate Staff Assignment
- **From Event Details**: View staff assigned to an event; add or remove Gate Staff.
- **From Member Details**: View events assigned to a Gate Staff member; add or remove events.
- **Rules**: Duplicate assignments must be prevented; removal must delete/operate on the assignment record.

---

## 5. Tickets, Analytics & Free-Ticket Allocation

### Tickets Inventory (Organizer & Admin)
- View tickets globally or filtered by event.
- Ticket detail surface shows attendee, event, zone, category, payment status, and entry status.
- **Privacy/Security Rule**: Never expose sensitive payment details or internal identifiers.

### Analytics (Organizer Only; Hidden for Admin)
- **`ANALYTICS` Overview**:
  - Search bar (`Search`).
  - Organization summary cards (`Total Events`, `Total Zones`).
  - `EVENT PERFORMANCE` list: event thumbnail, title, zone count, and `Sold`, `Available`, `Hold` counts.
- **Event-Level Analytics** (e.g., `THE MUSIC CARNIVAL`):
  - Expandable/collapsible zone accordions (`General Zone`, `VIP Zone`, etc.).
  - Per-zone breakdown: `Capacity`, `Sold`, `Available`, `Hold`.

### Free-Ticket Allocation
- **Hierarchy**:
  - `Organizer` → assigns to `Admin` or `Sub Admin`; can also revert allocations.
  - `Admin` → assigns to `Sub Admin`.
  - `Sub Admin` → views received allocations and returns unused tickets.
- **Technical Note**: Current free-ticket allocation history is **locally stored**, not synchronized across devices.

---

## 6. Scanner & Entry-Validation Flow (Sub Admin & Gate Staff)

1. Tap `Open scanner` on Sub Admin or Gate Staff dashboard.
2. Request camera permission.
3. Camera preview opens with:
   - Back `<` button, top-right flashlight toggle.
   - Lime-green corner-bracket QR frame.
   - Bottom status sheet: *"Align the QR inside the frame / Waiting for scan..."*.
4. Detect QR code and pause scanning.
5. Display **`TICKET VERIFICATION`** sheet:
   - Header: `TICKET VERIFICATION` + `ID: TWT_...`
   - Event & ticket summary card: Event name, Zone, Ticket category.
   - `Attendee details` card: `Ticket holder` name, `Phone number`.
   - `Entry information` card: `People allowed`, `Entries remaining`, `Valid until` date/time.
   - `People to admit` card (*"Select entry quantity"*): `- [count] +` stepper.
   - Actions: `Scan again` (secondary) and `Confirm Entry` (lime green primary CTA).
6. Allow scanning another ticket (`Scan again`).

### Critical Technical Boundary
- The documented scanner currently reads **raw QR data**, while the **backend validation API is pending**.
- **Rule**: Never display a ticket as successfully validated without backend confirmation, and never fake successful API responses.

---

## 7. Authentication, Settings & Account Security (All 4 Roles)

- **Login (`WELCOME BACK`)**:
  - Ticketwale logo + *"Sign in to manage your events and team."*
  - `Email address`, `Password` (eye toggle), `Remember me` checkbox.
  - Primary CTA: `Login securely`.
  - Secondary CTA: `Request registration`.
  - Footer note: *"Authorized Ticketwale organizers and staff"*.
- **`REQUEST REGISTRATION` Modal**:
  - *"Get started with Ticketwale — Want to manage events or join an existing team? Contact our support team to request access to the Ticketwale management panel."*
  - Support email box: `support@ticketwale.live` with copy icon and email compose CTA.
- **`SETTINGS` Screen**:
  - Profile card: initial avatar, full name, email, phone number, full-width lime role badge (`ORGANIZER`, `ADMIN`, `GATE STAFF`, etc.).
  - Menu items: `Delete account`, `Change Password`, `App version` (e.g., `1.0.3(14)`).
  - Bottom CTA: `Logout`.
- **`CHANGE PASSWORD` Modal**:
  - `Current Password`, `New Password`, `Confirm Password` (all with visibility toggles) + `Change password` lime CTA.
- **`REQUEST ACCOUNT DELETION` Modal**:
  - Explains deletion is handled by support via `support@ticketwale.live` (copy icon + `Compose deletion request` lime button opening prepared email) rather than immediate self-serve deletion.

### Figma Mockup Discrepancies Observed (QA Notes)
- In the **Admin Settings** mockup, `Change Password` is not shown between `Delete account` and `App version` (whereas Organizer, Sub Admin, and Gate Staff Settings mockups include `Change Password`).
- In the **Sub Admin Settings** mockup, the role pill currently shows `GATE STAFF` as a placeholder label instead of `SUB ADMIN`.
- In the **Request Registration** mockup, the CTA button label mistakenly says `Compose deletion request` (copy-paste from the deletion sheet) instead of a registration request label.

---

## 8. Customer-Facing Ticketwale App (Separate Product Surface)

Do not mix customer booking workflows into the management app. Documented customer screens include:
- `Home`
- `City Selection`
- `Events` / `Sports`
- `Search`
- `Event Details`
- `Zone Selection`
- `Ticket Selection`
- `Payment`
- `Booking Confirmation`
- `My Tickets`
- `Profile`
- `Notifications`
- `Ticket Transfer`
