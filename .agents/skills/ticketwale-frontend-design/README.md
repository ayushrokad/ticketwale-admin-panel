# Ticketwale Frontend Design Skill

A workspace-scoped Antigravity skill stored at `.agents/skills/ticketwale-frontend-design/` for designing, auditing, and upgrading the Ticketwale Admin Panel consistently across sessions.

## Contents

- `SKILL.md` — Activation metadata, design philosophy, anti-repetition rules, screen patterns by domain, 13-state checklist, viewport matrix (`360×800`, `393×852`, `768×1024`, `1440×1024`), and Phase A–F workflow discipline.
- `references/design-tokens-and-components.md` — Verified palette tokens, typography scale, layout shells (`DashboardShell`, `AppSidebar` + v3.0 `TicketNavChip`, `OrganizerCreationLayout`), existing UI primitives, and documented token gaps.
- `references/routes-and-permissions.md` — Full route inventory, role capabilities, business-rule locks, API endpoints, and strict pending-endpoint boundaries.

## How It Activates

Antigravity automatically discovers `.agents/skills/ticketwale-frontend-design/SKILL.md` whenever you work inside this repository on UI, layout, design-system, or screen-redesign tasks (for example when using Prompt 3 to improve one route at a time, such as `/events/:eventId` or `/scanner`).

## Recommended Single-Screen Usage

Ask for one route or logical batch at a time—for example:

> Using `ticketwale-frontend-design`, redesign `/events/:eventId` (`EventDetailsPage.tsx`) following Phases A–F. Preserve permissions and `AppSessionContext` contracts, and verify with `typecheck` and `build`.
