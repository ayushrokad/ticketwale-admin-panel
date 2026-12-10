# Organizer Panel UI/UX Audit

## 1. Root Causes Identified
1. **Desktop Width Collapse (`~600px`):** `OrganizerShell.tsx` previously wrapped the Topbar and `<main>` inside `.app-main-col` / `.app-main`, omitting Super Admin's `.app-main` (`flex: 1; min-width: 0`) + `.page-container` gutter wrapper defined in `src/styles/app.css`.
2. **Raw `UNAUTHORIZED` API Message:** Local dev shortcut sign-in issued `dev-local-*` tokens that were forwarded to `https://ticketwale.live/api/organizer/dashboard`, causing HTTP `401 UNAUTHORIZED`. The raw error string was surfaced verbatim without translation or re-authentication affordance.
3. **Inconsistent Primitives:** `TeamManagementPage.tsx` used bespoke green pill buttons (`#effadc`), and several Organizer screens rendered ad-hoc HTML tables/error boxes instead of Super Admin's `DataTable`, `SegmentedControl`, `Breadcrumbs`, `LoadingSkeleton`, `ErrorState`, and `UnavailableState`.

## 2. UI UX Pro Max Evaluation Notes
- Checked `.agents/skills/ui-ux-pro-max/` (Note: Windows Python CLI wasn't installed; applied UI UX Pro Max Quick Reference rules directly per `SKILL.md` instructions).
- Enforced clear visual hierarchy (`.page-header` + `.kpi-grid-4` + `.dash-hero-split`), tabular numerals (`.type-kpi`), non-color status indicators (`StatusBadge`), accessible `<Tooltip>` explanations on KPI metrics, and consistent `8px` spacing rhythm via CSS variables.
