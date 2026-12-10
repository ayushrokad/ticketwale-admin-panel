# UI UX Pro Max — Antigravity Skill Integration

## Purpose
UI UX Pro Max provides design-system intelligence, enterprise SaaS layout/hierarchy guidance, color/typography checks, chart recommendations, and UX/accessibility anti-pattern detection for Antigravity when developing or reviewing Ticketwale Super Admin.

## Installation Details
- **CLI Package:** `ui-ux-pro-max-cli` (`2.15.0`)
- **Command:** `uipro init --ai antigravity`
- **Antigravity Discovery Path:** `.agents/skills/ui-ux-pro-max/` (containing `SKILL.md`, `scripts/`, and `data/`)

## Ticketwale Design Constraints
When applying recommendations from UI UX Pro Max:
- **Typography:** Retain `Google Sans Flex` as the primary typeface and `JetBrains Mono` for tabular/numeric identifiers.
- **Visual Identity:** Keep the neutral-first enterprise SaaS palette, dark-charcoal sidebar with ticket-shaped active navigation, and restrained Ticketwale green/yellow accents.
- **Anti-Patterns:** Avoid excessive green, decorative gradients, fake number counting, or visual clutter across the 16 modules.
