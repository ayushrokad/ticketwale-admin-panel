# Design System Specification (`design-system-specification.md`)

**Milestone:** 2 — Master Design System (T0–T9 Complete, `Google Sans Flex` Override Applied)  
**Primary Authority:** `Ticketwale Super Admin Design Audit and Antigravity Task Plan.md` (plus Section 2 Typography Override)  
**Implementation Source:** [tokens.css](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/tokens.css) · [components.css](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/components.css) · [01-foundations.html](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/design-system/01-foundations.html)

---

## 1. Architecture & Precedence
This Design System is the single source of truth for every Ticketwale Super Admin screen. Individual pages and shared components MUST consume semantic tokens (`--bg-*`, `--text-*`, `--accent-*`, `--status-*`, `--chart-*`, `--space-*`) and never hard-code hex colors or duplicate component styles.

- **Visual Direction:** Neutral-first enterprise light theme (`#F2F4F3` canvas, `#FFFFFF` cards) with complete dark mode (`#0B0E0C` canvas, `#151A16` cards, `#1F2620` raised) and `prefers-contrast: more` overrides.
- **Reference Synthesis:** Combines **Google Admin** enterprise hierarchy & keyboard rigor, **Unity Cloud** calm framed KPIs & shortcuts, **Plain** hairline restraint & chart clarity, and **Eventbrite** lifecycle/payout precision.
- **Selective Brand Usage:** Ticketwale Olive-Lime (`#A5C94B`) is reserved strictly for interactive primary emphasis (at most one Option B primary CTA per view). Any official Ticketwale **yellow** brand accent awaits `Ticket.pdf` / brand asset verification (warning/payable amber tokens remain strictly semantic).
- **Deferred Scope (T10):** Liquid Glass / `backdrop-filter` effects are deferred; cards and content panels remain crisp solid stepped surfaces.

---

## 2. Sub-Specification Index
- [design-tokens.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/design-tokens.md) — 3-layer CSS custom property architecture
- [typography-guidelines.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/typography-guidelines.md) — `Google Sans Flex` (`400–600`) + `JetBrains Mono` + `12px` floor
- [color-usage-guidelines.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/color-usage-guidelines.md) — Stepped surfaces, Option B CTA, borderless pills, decoupled chart palette
- [spacing-and-layout-guidelines.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/spacing-and-layout-guidelines.md) — Numeric 8pt scale, concentric radii, 12-col responsive grids
- [accessibility-guidelines.md](file:///h:/Ayush%20Work/Ticketwale%20Super%20Admin%20v1/docs/design-system/accessibility-guidelines.md) — WCAG 2.x ratios (`47/47` verified), focus rings, hit targets, reduced motion, chart fallbacks
