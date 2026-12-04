# Sidebar & Workspace Navigation Audit

## 1. Audited Architecture (`Sidebar.tsx`, `AppShell.tsx`, `src/styles/app.css`)
- **Expanded Width:** `264px` (default on desktop).
- **Collapsed Width:** `72px` compact icon-only rail.
- **Navigation Structure:** 6 category groups (`Overview`, `Business`, `Finance`, `Operations`, `Insights`, `Administration`) covering all **16** permission-checked routes from `MASTER_NAVIGATION`.

## 2. Deficiencies Identified & Corrected
1. **Whole-Aside Scrolling:** Previously `overflow-y: auto` sat on `.app-sidebar`, scrolling the brand header and bottom footer away on shorter screens. Now `.app-sidebar` uses `overflow: hidden` with 3 strict areas: fixed `.sidebar-header`, independently scrollable `.sidebar-nav` (`flex: 1 1 auto; overflow-y: auto`), and fixed `.sidebar-footer`.
2. **Volatile Collapse State:** `collapsed` reset on every page reload. Now persisted cleanly in `localStorage` (`tw_sidebar_collapsed`).
3. **Static Group Headings:** Category headings (`Overview`, `Business`, etc.) are now collapsible workspace group toggles (`aria-expanded`), auto-expanding whichever group contains the active route and persisting group state in `localStorage` (`tw_sidebar_groups_v1`).
4. **Native HTML Tooltips:** Collapsed rail icons and collapsed profile avatar now use Base UI `<Tooltip side="right">` instead of plain browser `title` attributes.
5. **Fixed Account Footer:** Added a permanent `.sidebar-footer` profile card showing `user.displayName` and `user.roleLabel` in expanded mode and initials avatar + tooltip in collapsed rail mode.
