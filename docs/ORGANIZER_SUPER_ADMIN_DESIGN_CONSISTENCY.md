# Organizer & Super Admin Design Consistency Audit

## Principle
**One Ticketwale Design System. Multiple role-specific workspaces.**
The Organizer Panel (`src/app/organizer/` and `src/features/organizer/`) reuses the Super Admin visual language, CSS design tokens (`design-system/tokens.css`), and shared React components rather than maintaining a parallel visual theme.

## Shared Infrastructure Reused
- **Shell & Ticket Navigation:** [`OrganizerShell.tsx`](../src/app/organizer/OrganizerShell.tsx) reuses `.app-shell`, `.app-sidebar`, `SidebarNavItem` (ticket-stub cutout surface & perforation), `.app-topbar`, `.account-trigger`, `.popover-menu`, and `ToastProvider`.
- **Page Structure & Cards:** Organizer screens use `.page-header`, `.page-header-actions`, `.kpi-grid-4`, `.tw-card`, `.tw-card-compact`, and `.tw-card-interactive`.
- **Typography & Semantic Tokens:** Uses `Google Sans Flex` / `JetBrains Mono` classes (`.type-large-title`, `.type-title`, `.type-headline`, `.type-kpi`, `.type-body`, `.type-footnote`, `.type-caption`) and CSS variables (`--text-primary`, `--text-secondary`, `--danger`, `--space-*`, `--separator`).
- **Tables & Drawers:** Reuses [`DataTable`](../src/components/ui/DataTable.tsx), [`ViewModeToggle`](../src/components/ui/ViewModeToggle.tsx), [`DetailDrawer`](../src/components/ui/DetailDrawer.tsx), [`Button`](../src/components/ui/Button.tsx), [`FormField`](../src/components/ui/FormField.tsx), [`TextField`](../src/components/ui/controls/TextField.tsx), [`SelectField`](../src/components/ui/controls/SelectField.tsx), [`StatusBadge`](../src/components/ui/StatusBadge.tsx), and [`resolveModuleStatus`](../src/config/statusRegistry.ts).
- **Motion:** Protected globally by `<MotionConfig reducedMotion="user">` in `src/App.tsx` and `@/lib/motion` tokens.

## Intentional Domain Differences
- **Role-Scoped Navigation:** Organizer sidebar mounts only Organizer-ecosystem links (`Dashboard`, `Events`, `Analytics`, `Tickets`, `Complimentary`, `Orders`, `Gate Scanner`, `Team Members`, `Staff Assignments`, `Organization`, `Profile`) governed by `ORGANIZER_ROLE_PERMISSIONS`.
- **Separate Session & API Boundary:** Uses `OrganizerAuthProvider` (`tw_organizer_session_v1`) and `organizerApiClient.ts` (`jwt` header, `https://ticketwale.live/api`) so Organizer roles never inherit Super Admin privileges.
