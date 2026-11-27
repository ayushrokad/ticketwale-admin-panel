# Reference Repository Analysis — Ticketwale Product Redesign

Every repository listed below was directly inspected via `gh api` (repository metadata, full `LICENSE` text, directory trees, and real UI/controller/component source files) on **2026-11-27**. Only patterns directly verified in inspected files are documented below.

---

## Summary Comparison Matrix

| Repository | License | Primary Stack | Strongest Architectural Lesson for Ticketwale | Must NOT Copy |
|---|---|---|---|---|
| **HiEventsDev/Hi.Events** | GNU AGPL v3 (`LICENSE` + footer attribution notice) | React, TypeScript, Mantine, TanStack Table | Setup launch checklist inside Event Dashboard; URL query filter sync; shared capacity assignments; Check-In List operator guide | **Code copying prohibited (AGPL-3.0)**; Mantine UI library |
| **pretix/pretix** | GNU AGPL v3 (Commercial option) | Django Templates, Python, Bootstrap 3 | Asynchronous dashboard readiness warnings; shop QR/copy utility; dedicated Check-In Simulator & strict filter bar | **Code copying prohibited (AGPL-3.0)**; server-rendered Bootstrap 3 templates |
| **Attendize/Attendize** | Attribution Assurance License | Laravel Blade, Vue 1 / jQuery | High-contrast darkroom Check-In console (`CheckIn.blade.php`); event-scoped TopNav switcher | Legacy jQuery/Morris.js stack and Attribution footer constraints |
| **alfio-event/alf.io** | GNU GPL v3 (`GPL-3.0`) | Lit Web Components, TypeScript, Spring Boot | Strict separation of Organization-level vs Event-level route shells; deterministic check-in status state machine | **Code copying prohibited (GPL-3.0)**; Lit Web Components |
| **fossasia/eventyay** | Apache License 2.0 (`Apache-2.0`) | Django/Pretix control UI + Ember/Web | Onboarding welcome-wizard widget on empty dashboards; compact autofocus attendee filter bar on check-in | Mixed legacy conference CFP/talk schedules irrelevant to Ticketwale Admin |
| **openSUSE/osem** | MIT License (`MIT`) | Rails, HAML, Bootstrap | Sidebar conference context switcher; clear per-ticket turnover metrics (`Sold`, `Turnover`, `Price`) | HAML/Bootstrap server templates and conference paper flows |
| **indico/indico** | MIT License (`MIT`) | React, Python, Semantic UI | Registration table density and explicit attendee privacy/consent boundaries | Semantic UI framework and academic peer-review module |
| **satnaing/shadcn-admin** | MIT License (`MIT`) | React, Vite, Tailwind, shadcn/ui, TanStack Table | Single-view Dashboard Overview vs Analytics tab switch; faceted `DataTableToolbar` + column view options | Generic starter "Tasks" copy and non-ticket default sidebar visuals |
| **refinedev/refine** | MIT License (`MIT`) | React, TypeScript (`@refinedev/core`) | `syncWithLocation` list state, explicit `<Show isLoading>` skeletons avoiding 404 flashes, `AutoSave` / unsaved-changes guards | Heavy external Refine runtime wrappers over `AppSessionContext` |
| **marmelab/react-admin** | MIT License (`MIT`) | React, TypeScript, MUI (`ra-ui-materialui`) | First-class `<Offline>` + ErrorBoundary resource wrappers and contextual `<Aside>` metadata panels on detail pages | Material UI (`MUI`) visual chrome |
| **tabler/tabler** | MIT License (`MIT`) | Astro, SCSS, Bootstrap JS | Mixed-density executive grid (spark stats + area chart + pipeline funnel + recent activity); folded sidebar ARIA state sync | Bootstrap SCSS dependency & 8-card uniform stat walls |
| **tremorlabs/tremor** | Apache License 2.0 (`Apache-2.0`) | React, Tailwind CSS, Recharts, Radix | **`BarList`** horizontal proportional fill rows, **`AreaChart`** / `CategoryBar` patterns for zone sell-through and analytics | Unconstrained external dependency bloat if custom lightweight SVGs/minimal Recharts cover needs |
| **ant-design/ant-design-pro** | MIT License (`MIT`) | React, Umi, Ant Design Plots | Linked Analytics dashboard (date-range presets + segmented channel filter + proportional chart paired with ranked list) | Ant Design library and Chinese mock labels |

---

## 1. Event Ticketing & Venue Operations References

### 1.1 HiEventsDev/Hi.Events (`HiEventsDev/Hi.Events`)
- **License**: GNU AGPL v3 (requires attribution footer on all derived/modified UIs — **strictly study UX patterns only; write clean original React code for Ticketwale**).
- **Inspected Files**:
  - `frontend/src/components/routes/event/EventDashboard/index.tsx`
  - `frontend/src/components/routes/event/EventDashboard/SetupChecklist.tsx`
  - `frontend/src/components/routes/event/CheckInLists/index.tsx`
  - `frontend/src/components/routes/event/CapacityAssignments/index.tsx`
- **Relevant Modules**: Event command-center dashboard, draft launch checklist, check-in lists, capacity assignments, filter-synced paginated tables.
- **Best UX Patterns**:
  - `SetupChecklist` tracks concrete launch milestones (`hasEventDetails`, `productCount > 0`, `eventImages`, `onPublish`) dynamically inside Draft Event view and congratulates on live transition instead of showing passive warning badges.
  - `EventDashboard` intelligently picks default date range (`last_30_days` for active vs `event_full` for ended events) and pairs summary stats with `ProductSalesChartCard` + `RevenueChartCard` + `NextOccurrenceHero`.
  - `useFilterQueryParamSync` keeps search, sort, and page parameters in the URL across list -> detail -> back navigation.
- **Best UI Patterns**: Distinct `EventDashboard` asymmetric visual hierarchy; clear informational `Callout` in `CheckInLists` explaining gate operator scope; explicit `TableSkeleton` loaders matching real table geometry.
- **What Ticketwale Can Learn & Where to Apply**:
  - Replace Event Details' flat KPI grid + plain zones box with an **Event Command Center** (`Hero Cover + Launch Readiness Checklist` when Draft + **Capacity Progress Bars** + Staff Rail + Quick Links to filtered Tickets/Analytics).
  - Persist `search`, `eventId`, `status`, and `page` in URL query params on `Events`, `Tickets`, `Orders`, and `ScanHistory`.
- **What NOT to Copy**: Do not reuse AGPL source code, Mantine components, Stripe-onboarding checklist steps (payment setup is outside Ticketwale Admin scope), or customer homepage designer modules.

### 1.2 pretix/pretix (`pretix/pretix`)
- **License**: GNU AGPL v3 + Commercial (`LICENSE` inspected — **UX concepts only; zero source reuse**).
- **Inspected Files**:
  - `src/pretix/control/templates/pretixcontrol/event/index.html`
  - `src/pretix/control/templates/pretixcontrol/checkin/index.html`
- **Relevant Modules**: Event overview, async warnings bar, check-in list management & verification simulator, export toolbars.
- **Best UX Patterns**:
  - Asynchronous `#warnings_target` banner at the top of Event Overview highlights blockers cleanly without cluttering action buttons.
  - Dedicated **Check-in Simulator** link right inside Check-In List controls alongside clear gate-filter forms.
  - Shop/Event URL copy-to-clipboard + quick QR generation trigger directly under event header.
- **Best UI Patterns**: Compact timeline fragment (`fragment_timeline.html`) showing upcoming operational milestones and clean filter bar before dense check-in tables.
- **What Ticketwale Can Learn & Where to Apply**:
  - Add an operational **Readiness & Anomaly Banner** (`#warnings_target` equivalent) on `EventDetailsPage` & `DashboardPage` (flagging negative zone availability, zero-zone drafts, or unstaffed upcoming published events).
  - Add clean one-click copy + Event Check-in URL/QR summary on Event Details and Ticket Details.
- **What NOT to Copy**: Multi-line Bootstrap 3 form markup, CSV/PDF plugin extension infrastructure, and subevent voucher complexity not in Ticketwale spec.

### 1.3 Attendize/Attendize (`Attendize/Attendize`)
- **License**: Attribution Assurance License (`Copyright (c) 2019 Attendize` — **UX study only**).
- **Inspected Files**:
  - `resources/views/ManageEvent/Dashboard.blade.php`
  - `resources/views/ManageEvent/CheckIn.blade.php`
  - `resources/views/ManageEvent/Attendees.blade.php`
  - `resources/views/ManageEvent/AccessCodes.blade.php`
- **Relevant Modules**: Event Dashboard, dedicated Door Check-In page, Attendees list.
- **Best UX Patterns**:
  - `CheckIn.blade.php` strips away the sidebar and bright dashboard chrome completely, rendering a **dark high-contrast venue check-in console** (`#2E3254`) with oversized search + QR scan trigger anchored right at the top for fast door scanning under poor lighting.
  - Instant feedback + modal triggers rather than nested multi-step navigation at the gate.
- **Best UI Patterns**: Event Dashboard mixes revenue/ticket stat boxes directly alongside visual sales graphs; focused full-bleed Check-In workspace.
- **What Ticketwale Can Learn & Where to Apply**:
  - Transform `/scanner` (`ScannerPage`) from a bright 2-column white card screen into a **high-contrast dark-graphite `#141715` Gate Mode Workspace** with an oversized camera/QR viewfinder, large thumb-friendly (`>= 48px`) Flash/Switch/Manual toggles, and slide-up verification outcome sheet.
- **What NOT to Copy**: Legacy Bootstrap 3 / Vue 1 markup, jQuery DOM injection, or Facebook Graph share counters.

### 1.4 alfio-event/alf.io (`alfio-event/alf.io`)
- **License**: GNU GPL v3 (`GPL-3.0` — **architecture study only; zero code copying**).
- **Inspected Files**:
  - `frontend/admin/src/admin-routes.ts`
  - `frontend/admin/src/admin-route-paths.test.ts`
  - `frontend/admin/src/admin-config.ts`
  - `src/main/java/alfio/manager/CheckInManager.java`
- **Relevant Modules**: Admin vs Event route isolation, `detail-list`, `choice-cards`, `empty-state`, strict check-in result FSM.
- **Best UX Patterns**:
  - Route architecture preserves DOM/filter/pagination state when only query params change (`filters, pagination` preserved cleanly).
  - `CheckInManager` models explicit, non-ambiguous check-in outcomes (`MUST_PAY`, `OK`, `ALREADY_CHECKED_IN`, `INVALID_TICKET`) rather than boolean pass/fail.
- **Best UI Patterns**: Specialized visual `choice-cards`, `detail-list`, and reusable `empty-state` web components instead of generic `card > key:value` pairs.
- **What Ticketwale Can Learn & Where to Apply**:
  - Enforce explicit Ticketwale verification outcomes (`VALID`, `ALREADY_USED`, `WRONG_EVENT`, `EXPIRED`, `CANCELLED`, `INVALID`, `NETWORK_ERROR`, `SERVICE_UNAVAILABLE`) with distinct iconography/actions, and preserve filter query state on list views.
- **What NOT to Copy**: GPL-licensed source code or Lit component styling / Java enterprise payment proxy abstractions.

### 1.5 fossasia/eventyay (`fossasia/eventyay`)
- **License**: Apache License 2.0 (`Apache-2.0`).
- **Inspected Files**:
  - `app/eventyay/control/templates/pretixcontrol/admin/dashboard.html`
  - `app/eventyay/control/templates/pretixcontrol/event/dashboard_widget_welcome.html`
  - `app/eventyay/control/templates/pretixcontrol/checkin/index.html`
- **Relevant Modules**: Welcome wizard empty states, compact autofocus gate search, admin refresh controls.
- **Best UX Patterns**:
  - `welcome-wizard` widget gives clear guided onboarding (`title`, `subtitle`, contextual explanation, primary CTA) when an event or organizer workspace has zero configured records.
  - Check-in list puts `autofocus` on the attendee/ticket lookup input inside an integrated search-group bar so keyboard/handheld-scanner staff never click to focus first.
- **Best UI Patterns**: Compact metric tiles paired with immediate navigation targets and inline filter search bar.
- **What Ticketwale Can Learn & Where to Apply**:
  - Add autofocus and instant submit on `ManualVerificationPage`, and replace generic `"No records found"` cards with domain-specific onboarding cards (`EventsPage`, `EventZonesPage`, `OrdersPage`, `NotificationsPage`).
- **What NOT to Copy**: Legacy server-rendered Pretix HTML structure or speaker/CFP schedule management screens.

### 1.6 openSUSE/osem (`openSUSE/osem`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `app/views/layouts/_admin_sidebar.html.haml`
  - `app/views/admin/tickets/index.html.haml`
  - (Plus inspected `recent_registrations` excerpt in admin views tree scan.)
- **Relevant Modules**: Sidebar event context switcher, Admin Tickets turnover table, destructive confirmation warnings.
- **Best UX Patterns**:
  - Explicit destructive-delete copy detailing downstream impact (`confirm: "Attention: All ticket purchases will be also deleted!"`).
  - Tickets table highlights commercial clarity (`Price`, `Sold`, `Turnover`, active ticket type) in scannable aligned columns.
- **Best UI Patterns**: Contextual switcher inside sidebar top area and role-checked links (`can? :edit, @conference`).
- **What Ticketwale Can Learn & Where to Apply**:
  - Pair each Event Card & Zone Details tier with clean **Revenue / Turnover + Sold/Total** aligned tabular stats, and make destructive modals (`Delete Event`, `Delete Zone`, `Delete Member`, `Revert Allocation`) state exact downstream consequences (e.g., published event automatically reverting to `DRAFT` when its last zone is deleted).
- **What NOT to Copy**: HAML/Bootstrap styling or sidebar dropdown replacing Ticketwale's clean `#141715` Ticketwale logo header rules (`BRAND_GUIDELINES_V1.md:44–49`).

### 1.7 indico/indico (`indico/indico`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `indico/modules/events/registration/client/js/components/ConsentToPublishDropdown.jsx`
  - `indico/modules/events/registration/client/js/components/ConsentToPublishEditor.jsx`
  - `indico/modules/events/registration/client/js/components/participant-list/ParticipantTable.tsx`
- **Relevant Modules**: Participant/attendee directory, privacy visibility controls, inline mutation status indicator.
- **Best UX Patterns**:
  - Clear human explanation of what attendee PII is restricted to organizers vs visible to operators (`ConsentToPublishDropdown`).
  - Optimistic/inline request state (`status = 'loading' | 'success'`) next to small toggle controls so operators never double-click switches.
- **Best UI Patterns**: High-density participant management table separating metadata cleanly from bulk actions.
- **What Ticketwale Can Learn & Where to Apply**:
  - Apply inline pending/saved feedback on Zone Category Active/Inactive `<Switch>` toggles (`ZoneDetailsPage`) and Notification read toggles (`NotificationsPage`), and keep explicit privacy-masking badges (`Phone & billing details masked`) on `TicketDetailsPage` and `OrderDetailsPage`.
- **What NOT to Copy**: Semantic UI primitives or academic abstract-review workflows.

---

## 2. Admin UI & Design System References

### 2.1 satnaing/shadcn-admin (`satnaing/shadcn-admin`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `src/features/dashboard/index.tsx`
  - `src/features/dashboard/components/analytics.tsx`
  - `src/components/layout/app-sidebar.tsx`
  - `src/components/data-table/toolbar.tsx`
- **Relevant Modules**: Dashboard multi-tab workspace (`Overview` / `Analytics`), `DataTableToolbar` (`search` + `DataTableFacetedFilter` + `DataTableViewOptions`), authenticated layout shell.
- **Best UX Patterns**:
  - `DataTableToolbar` unifies search, multi-value faceted filter popovers, `"Reset"` button (appears only when filters are active), and column visibility options in one crisp 32px–40px horizontal strip—eliminating duplicate status tabs + pills like we currently have on `DashboardPage`.
  - Clean separation between Overview KPIs+Activity and deep Analytics via segmented sub-views rather than stacking everything vertically.
- **Best UI Patterns**: Balanced asymmetric 2-column dashboard body (`col-span-4` Overview Chart + `col-span-3` Recent Sales / Activity List) below one compact KPI row.
- **What Ticketwale Can Learn & Where to Apply**:
  - Adopt the **asymmetric Chart + Recent Activity / Live Check-in feed** layout on `DashboardPage` (Organizer) and `AdminDashboardPage`, and build a shared `<DataToolbar>` with a conditional `"Clear"` action for `OrdersPage`, `TicketsPage`, `TeamPage`, and `ScanHistoryPage`.
- **What NOT to Copy**: Do NOT replace Ticketwale's approved **v3.0 SVG Ticket Nav Chip sidebar** (`AppSidebar.tsx`, `TicketNavChip.tsx`) with generic `shadcn-admin` `SidebarMenuButton` styling, and do NOT keep "Shadcn-Admin" multi-team switcher headers.

### 2.2 refinedev/refine (`refinedev/refine`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `examples/base-antd/src/pages/posts/list.tsx`
  - `examples/base-antd/src/pages/posts/edit.tsx`
  - `examples/base-antd/src/pages/posts/show.tsx`
- **Relevant Modules**: List query synchronization (`syncWithLocation`), Show page loading state handling, unsaved form protection.
- **Best UX Patterns**:
  - `PostShow` wraps its detail canvas in `<Show isLoading={isLoading}>` and loads dependent relations cleanly (`enabled: !!record`), preventing Ticketwale's current bug where detail pages (`ZoneDetailsPage`, `EventZonesPage`, `TicketDetailsPage`, `OrderDetailsPage`) flash `"Not Found"` while `dashboardStatus === 'loading'`.
  - `warnWhenUnsavedChanges: true` built consistently into edit/create workflows.
- **Best UI Patterns**: Field-level skeleton placeholders inside detail screens rather than blank screens.
- **What Ticketwale Can Learn & Where to Apply**:
  - Introduce a reusable `<ResourceGuardState status={dashboardStatus} error={dashboardError} onRetry={retryFetch}>` wrapper across all 13 pages so loading, API error, and missing-record states follow a predictable order (`loading` -> `error + Retry` -> `not found / empty` -> `loaded`).
- **What NOT to Copy**: Do not introduce `@refinedev/core` or `@refinedev/antd` dependencies into Ticketwale's lean Vite stack.

### 2.3 marmelab/react-admin (`marmelab/react-admin`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `packages/ra-ui-materialui/src/detail/ShowView.tsx`
  - `packages/ra-ui-materialui/src/layout/Layout.tsx`
- **Relevant Modules**: Resource `ShowView` composition (`actions`, `aside`, `offline`, `error`, `emptyWhileLoading`), layout ErrorBoundary + SkipNavigationButton.
- **Best UX Patterns**:
  - First-class `<Offline>` + `emptyWhileLoading` handling directly in resource detail containers so standalone or detail screens degrade gracefully without custom per-page boilerplate.
  - Optional `aside` rail beside main detail views displays relational context (e.g., Zone Capacity Summary, Assigned Gate Staff, Order summary) without forcing a vertical stack of full-width cards.
  - `SkipNavigationButton` at the shell root improves keyboard accessibility.
- **Best UI Patterns**: Master content + compact context `aside` composition for detail pages.
- **What Ticketwale Can Learn & Where to Apply**:
  - Add `<SkipToContent>` button at the top of `DashboardShell.tsx` / `OrganizerCreationLayout.tsx`; give `OrderDetailsPage`, `TicketDetailsPage`, and `ZoneDetailsPage` distinct asymmetric main-canvas + contextual `aside` rail compositions.
- **What NOT to Copy**: MUI styling (`@mui/material`), `EditGuesser` magic generators, or `ra-core` context engine.

### 2.4 tabler/tabler (`tabler/tabler`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `preview/pages/dashboard-crm.astro`
  - `core/js/src/sidebar.ts`
- **Relevant Modules**: Folded sidebar accessibility & click-outside controller, CRM/analytics dashboard grid composition.
- **Best UX Patterns**:
  - `sidebar.ts` manages `aria-pressed` synchronization across sidebar toggles and safely handles synthetic clicks/outside dismissal on collapsed flyouts (`instanceof Element` guards).
  - `dashboard-crm.astro` shows how **time-series trend (`MrrOverview`) + stage breakdown (`PipelineFunnel`) + operational lists (`TasksDue`, `RecentActivity`)** turn an operations dashboard into a decision hub rather than a static scorecard.
- **Best UI Patterns**: Compact stat blocks with micro change/ratio indicators paired with wide charts and compact operational queues.
- **What Ticketwale Can Learn & Where to Apply**:
  - Harden `AppSidebar.tsx` mobile drawer + collapsed rail ARIA/keyboard (`Escape` close, `aria-modal="true"`, `aria-pressed`) inspired by `sidebar.ts`; pair compact KPI figures with actionable queues (e.g., **Upcoming Drafts Needing Zones**, **Recent Venue Scans**, **Unread Operational Alerts**) on dashboards.
- **What NOT to Copy**: Bootstrap JS dropdown coupling or the 8-uniform-KPI-tile wall at the top of `dashboard-crm.astro`.

### 2.5 tremorlabs/tremor (`tremorlabs/tremor`)
- **License**: Apache License 2.0 (`Apache-2.0`).
- **Inspected Files**:
  - `src/components/BarList/BarList.tsx`
  - `src/components/AreaChart/AreaChart.tsx`
  - `src/components/AreaChart/areachart.spec.ts`
- **Relevant Modules**: `BarList` proportional comparison rows, `AreaChart` interactive legends & accessible focus ring patterns.
- **Best UX Patterns**:
  - `BarList` encodes each row's proportion *inline* via a subtle full-height fill bar behind the item label + right-aligned `tabular-nums` metric (`sortOrder="descending"`), eliminating heavy bordered tables when comparing 4–10 zones, events, or ticket categories!
  - `AreaChart` pairs interactive legend toggles with keyboard focus rings (`focusRing`) and clean tooltips.
- **Best UI Patterns**: Ultra-clean data-forward visual blocks—high whitespace, crisp borders, proportional fills in soft Olive/Lime tint (`#F4FFB8` / `#E6ECC5`), `#11181C` tabular numbers.
- **What Ticketwale Can Learn & Where to Apply**:
  - Build a native zero-bloat **`<CapacityBarList>`** (adapted from `BarList`'s MIT/Apache-2.0 concept in Ticketwale's lime/olive/danger tokens) for **`AnalyticsPage`**, **`EventDetailsPage` Zone Breakdown**, and **`FreeTicketsPage` Allocation Balance**!
  - Add clean SVG/canvas **Sales & Check-in Trend / Funnel visuals** derived strictly from real loaded orders/tickets/analytics data (displaying empty/no-series state rather than fabricated points when API returns no time-series).
- **What NOT to Copy**: Heavy generic `@remixicon` dependency (`Ticketwale` uses `lucide-react`) or placeholder story mock data.

### 2.6 ant-design/ant-design-pro (`ant-design/ant-design-pro`)
- **License**: MIT License (`MIT`).
- **Inspected Files**:
  - `src/pages/dashboard/analysis/index.tsx`
  - `src/pages/dashboard/analysis/components/ProportionSales.tsx`
- **Relevant Modules**: Analytics workspace composition, period preset switching, segmented distribution view (`Segmented` + Chart).
- **Best UX Patterns**:
  - Combines a date/event range filter + `Segmented` category mode switch + proportional distribution visual inside one analytical card (`ProportionSales`) alongside ranked item breakdowns.
- **Best UI Patterns**: Visual separation between macro KPIs, time/channel trend panel, and category proportion panel.
- **What Ticketwale Can Learn & Where to Apply**:
  - Upgrade `AnalyticsPage` (`Organizer`-only) from flat 5-col text boxes into a three-tier analytical workspace:
    1. Clean **Macro Health Strip** (anchored by authoritative `/organizer/analytics` data),
    2. **Event Performance Ranking (`BarList`-style + Negative Inventory Alert Banner)**, and
    3. **Interactive Event Zone & Category Drilldown Sheet** consuming `/organizer/analyticsEvent/{eventId}` with proportional capacity/sold/hold stacked bars!
- **What NOT to Copy**: Ant Design component styling, Umi routing, or hardcoded demo service mocks (`_mock.ts`).
