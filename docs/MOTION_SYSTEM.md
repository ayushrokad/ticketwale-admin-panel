# Ticketwale Unified Motion System (`motion/react`)

## 1. Architecture Overview

Ticketwale uses the official [`motion`](https://motion.dev/) React package (`"motion": "^15.0.2"`, imported exclusively via `motion/react`) configured through a single centralized component and token architecture under `src/components/motion/`, with `src/lib/motion/index.ts` re-exporting from that canonical source so zero parallel animation systems exist across Super Admin, Admin, Organizer, or Sub Admin panels.

All animations strictly animate GPU-composited properties (`opacity`, `transform`), avoid large per-row table entrance staggers, keep durations disciplined (`100ms`–`240ms`), and respect user accessibility preferences globally via `<MotionProvider>` (`<MotionConfig reducedMotion="user">` wrapped around the entire application in `src/App.tsx`).

---

## 2. File & Component Inventory

| File | Responsibility | Key Exports |
| --- | --- | --- |
| `src/components/motion/motionConfig.ts` | Centralized easing, spring, transition timings, and stagger guardrails | `MOTION_EASE`, `MOTION_SPRING_SUBTLE`, `motionTransitions`, `MOTION_LIMITS` |
| `src/components/motion/motionPresets.ts` | Shared GPU-safe `Variants` and interaction targets | `pageEntranceVariants`, `pageReducedVariants`, `cardEntranceVariants`, `sectionEntranceVariants`, `modalVariants`, `backdropVariants`, `drawerRightVariants`, `popoverVariants`, `dropdownVariants`, `tooltipVariants`, `toastVariants`, `feedbackVariants`, `listContainerVariants`, `listItemVariants`, `interactiveHover`, `interactiveTap`, `motionPresets` |
| `src/components/motion/MotionProvider.tsx` | Global reduced-motion & shared transition root boundary | `MotionProvider` (`<MotionConfig reducedMotion="user">`) |
| `src/components/motion/MotionPage.tsx` | Route-keyed page entrance transition wrapper | `MotionPage` |
| `src/components/motion/MotionContainers.tsx` | Subtle surface & section entry with interactive card press/hover | `MotionCard`, `MotionSection` |
| `src/components/motion/MotionOverlaysAndFeedback.tsx` | Overlay (modal, drawer, popover, tooltip), stagger list, and feedback transitions | `MotionModalContent`, `MotionDrawerContent`, `MotionPopoverContent`, `MotionTooltipContent`, `MotionList`, `MotionListItem`, `MotionFeedback` |
| `src/components/motion/MotionInteractions.tsx` | Tab shared `layoutId` pill highlight, tap feedback, and subtle row wrapper | `MotionTabHighlight`, `MotionTapWrapper`, `MotionTableRow` |
| `src/components/motion/MotionAliases.tsx` | Semantic wrappers unifying `components/ui/*` and `motion/*` | `MotionButton`, `MotionIconButton`, `MotionModal`, `MotionDrawer`, `MotionDropdown`, `MotionPopover`, `MotionTooltip`, `MotionAccordion` |
| `src/components/motion/index.ts` | Canonical barrel entry point | Re-exports all presets, config, containers, and overlays |
| `src/lib/motion/index.ts` | Compatibility alias re-exporting `../../components/motion` | Ensures legacy `@/lib/motion` imports stay synchronized |

---

## 3. Timing & Motion Standards

| Category | Transition Token | Duration / Physics | Easing / Behavior |
| --- | --- | --- | --- |
| Tap / Press / Tooltip | `motionTransitions.instant` | `0.10s` | `[0.22, 1, 0.36, 1]` |
| Page / Popover / Exit | `motionTransitions.fast` | `0.14s` | `[0.22, 1, 0.36, 1]` |
| Cards / Modals | `motionTransitions.standard` | `0.20s` | `[0.22, 1, 0.36, 1]` |
| Sections / Drawers | `motionTransitions.gentle` / `drawer` | `0.24s` | `[0.22, 1, 0.36, 1]` |
| Active Tab Indicator | `motionTransitions.tabSpring` | `stiffness: 420, damping: 34, mass: 0.8` | Crisp non-bouncy layout transition (`layoutId` isolated per control via `React.useId()`) |

**Guardrails (`MOTION_LIMITS`):**
- Maximum staggered list items: `12` (`staggerStepSeconds: 0.03`).
- Individual `<DataTable>` table rows do **not** run mount stagger animations; rows rely on lightweight CSS hover highlight (`--bg-table-row-hover`) to preserve fast sorting/pagination on dense datasets.
- Chart values (`Recharts`) never distort data timing or fake telemetry.

---

## 4. Integration Across Shared Primitives & All Panels

- **Shell & Page Transitions:** `AppShell` (Super Admin) and `OrganizerShell` (Organizer, Admin, Sub Admin, Gate Staff) wrap main route outlets in `<MotionPage routeKey={location.pathname}>`.
- **Navigation:** `SidebarNavItem` uses Motion opacity transition on the active Ticket-shaped navigation cutout while preserving exact brand SVG geometry across panels.
- **Buttons:** `Button.tsx` renders `motion.button` with `whileTap={interactiveTap}` when enabled (`disabled`/`loading` suppress tap motion; `loading` renders animated `Loader2` `.tw-spin`).
- **Cards:** `KpiCard`, `SummaryKpiGrid`, and `RecordCard` animate subtly on entrance and apply `interactiveTap` only when clickable (`onClick` / `onOpenDefinition` provided).
- **Overlays & Portals:**
  - `ConfirmDialog` and `Modal` (plus Base UI delete dialogs in `EventDetailsPage` and `ZonesSection`) render inside `<MotionModalContent>`.
  - `DetailDrawer` renders inside `<MotionDrawerContent>`.
  - `SmartPopover` (`SelectField`, `MultiSelect`, `DatePicker`, `DataTable` column chooser, pagination selector) animates inside `<MotionPopoverContent>` inside the Base UI Floating UI portal without altering flip/shift positioning coordinates.
  - `Tooltip` renders inside `<MotionTooltipContent>`.
- **Tabs & Feedback:** `SegmentedControl` (used directly and by `SubNavTabs`) uses `<MotionTabHighlight>` (`layoutId`) for active segment transitions; `Toast` uses `<AnimatePresence>` with `toastVariants`; `Accordion` uses `<MotionAccordion>`; `StateViews` uses `<MotionFeedback>`.

---

## 5. Accessibility & Verification

- **Reduced Motion:** `<MotionConfig reducedMotion="user">` disables transform motion when `prefers-reduced-motion: reduce` is enabled; `MotionPage`, `Button`, `KpiCard`, `SummaryKpiGrid`, `RecordCard`, `SegmentedControl`, and `src/styles/app.css` also honor reduced motion explicitly.
- **Automated Verification:** Covered by `src/tests/motionAndUiQuality.test.tsx`, `src/tests/floatingPositioning.test.tsx`, `src/tests/sidebarTicketNav.test.tsx`, `src/tests/controlsAndFilters.test.tsx`, `src/tests/interactionAffordance.test.tsx`, and `src/tests/allPages.test.tsx`.
