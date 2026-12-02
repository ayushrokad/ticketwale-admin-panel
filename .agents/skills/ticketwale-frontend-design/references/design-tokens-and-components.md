# Verified Design Tokens & Existing Components Reference

> **Snapshot Verified On**: `2026-11-30` against actual files in `design-system/`, `src/index.css`, `src/components/ui/`, `src/components/shared/`, and `src/components/layout/`.
> Check this document before styling or importing components so you never invent non-existent utilities or tokens.

---

## 1. Design Token Sources

- CSS Primitives: `design-system/tokens.css`
- CSS Semantics: `design-system/semantic-tokens.css`
- Token JSON: `design-system/tokens.json`
- Tailwind v4 `@theme` & base utilities: `src/index.css`

### Active Palette Tokens (`src/index.css` `@theme`)

| Tailwind Utility Token | Hex Value | Intended Purpose |
| :--- | :--- | :--- |
| `--color-tw-canvas` | `#F4F5F3` | Main app canvas and TicketNavChip surface |
| `--color-tw-surface` | `#FFFFFF` | Cards, forms, panels, header |
| `--color-tw-subtle` | `#ECEEE9` | Subtle neutral fills and secondary button hover |
| `--color-tw-border` | `#E2E5DE` | Standard card, table, and input borders |
| `--color-tw-border-strong` | `#CBD0C5` | Outline controls and hover border emphasis |
| `--color-tw-ink` | `#11181C` | Primary body text and headings |
| `--color-tw-ink-muted` | `#5A625E` | Secondary labels, helper copy, metadata |
| `--color-tw-lime` | `#DFFF64` | Focal CTA fills (`variant="default"` Button / highlight) |
| `--color-tw-lime-hover` | `#D4F74A` | Primary CTA hover |
| `--color-tw-lime-soft` | `#F4FFB8` | Active indicator halo |
| `--color-tw-lime-border` | `#E6ECC5` | Highlighted CTA/card accent border |
| `--color-tw-lime-ink` | `#2D3600` | High-contrast olive text inside soft lime highlights |
| `--color-tw-charcoal` | `#141715` | Sidebar shell, active tabs, dark primary CTA |

### Typography Utilities (`src/index.css`)
- Primary/Display font: `'Google Sans Flex', ui-sans-serif, system-ui, sans-serif` (`index.html` links Google Sans Flex).
- `.tw-heading`: bold (`700`), `font-style: normal`, `-0.02em` tracking. **Never reintroduce italic uppercase section/page headings.**
- `.tw-tabular`: `font-variant-numeric: tabular-nums` — mandatory on financial amounts, counts, capacities, percentages, and scan counters.

### Known Token Drift & Primitive Gaps (To Fix in Batch 0 / Phase 3)
Do not rely blindly on unfixed tokens without checking:
1. `design-system/tokens.css:11` sets `--tw-color-canvas: #F7F8F2`, whereas `design-system/tokens.json` and `src/index.css` use `#F4F5F3`. Unify on `#F4F5F3` in Batch 0.
2. `design-system/tokens.css:31` and `src/index.css:8` currently map `--tw-font-mono` / `--font-mono` to `'Google Sans Flex'` instead of a true monospace stack (`ui-monospace`).
3. `src/components/ui/dialog.tsx` currently paints `DialogContent` with `bg-tw-canvas` (`#F4F5F3`) instead of `bg-tw-surface` (`#FFFFFF`), uses `max-h-[90vh]` instead of `90dvh`, and lacks `<DialogFooter>`.
4. `src/components/ui/input.tsx` currently uses `focus-visible:ring-tw-lime` (low contrast on white inputs) and lacks built-in `aria-invalid` error ring styling.
5. `src/components/ui/controls.tsx` exports `Tabs`, `Switch`, `Checkbox`, but does not yet wrap installed `@radix-ui/react-select` (several pages still use native `<select>` elements).
6. Note on git history: Commit `41a4118` implemented these fixes plus shared `ResourceGuard`, `DataToolbar`, `CapacityBarList`, `PaginationBar`, `QrMatrixSvg`, and `useQueryFilters`, but commit `2320c91` accidentally reverted the working tree. Do not import those components unless Batch 0 restores and verifies them on the current branch.

---

## 2. Currently Verified UI Primitives (`src/components/ui/`)

| File | Exports | Props / Variants Currently Available |
| :--- | :--- | :--- |
| `button.tsx` | `Button`, `ButtonProps` | `variant`: `default`, `dark`, `secondary`, `outline`, `ghost`, `destructive`; `size`: `default` (`h-10`), `sm` (`h-8.5`), `lg` (`h-12`), `icon` (`h-9 w-9`); `asChild` |
| `badge.tsx` | `Badge`, `BadgeProps` | `variant`: `lime`, `published`, `draft`, `info`, `neutral`, `danger`, `preview` |
| `card.tsx` | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent` | Standard rounded-2xl `bg-tw-surface` border container |
| `controls.tsx` | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`, `Switch`, `Checkbox` | Radix UI wrapped controls |
| `dialog.tsx` | `Dialog`, `DialogTrigger`, `DialogClose`, `DialogContent`, `DialogHeader`, `DialogTitle`, `DialogDescription` | Portal + blurred overlay modal |
| `input.tsx` | `Label`, `Input`, `Textarea` | Standard form inputs |
| `tooltip.tsx` | `Tooltip`, `TooltipTrigger`, `TooltipContent`, `TooltipProvider` | Radix tooltip (`#141715` dark surface) |

---

## 3. Currently Verified Layout & Shared Components

### Layouts (`src/components/layout/`)
- `OrganizerManagementLayout.tsx` -> renders `DashboardShell`
- `DashboardShell.tsx` -> dark `AppSidebar` (expanded `248px` / rail `76px` / mobile drawer), sticky `AppHeader` (`60px`), offline & initial-password banners, bottom mobile nav (`min-[900px]:hidden`).
- `AppSidebar.tsx` + `TicketNavChip.tsx` (`src/lib/sidebarTicketGeometry.ts`) -> signature v3.0 connected SVG ticket active highlight. **Preserve exact SVG geometry, slot pitch (`48px`), and ticket height (`44px`).**
- `AppHeader.tsx` -> sidebar toggle button, organization/role breadcrumb, page title, notifications bell badge, and minimal account dropdown (`Identity`, `Change password`, `Logout`).
- `OrganizerCreationLayout.tsx` + `src/components/creation/CreationProgress.tsx` -> distraction-free full-page shell for Create/Edit Event & Create/Edit Zone (unsaved-changes confirmation modal, sticky footer).

### Shared Components (`src/components/shared/` & `src/components/`)
- `TicketwaleBrand.tsx`: `TicketwaleMark`, `TicketwaleLogo` — always use official brand image/SVG assets rather than recreating logos with text.
- `KpiCard.tsx`: Metric summary card (`label`, `value`, `hint`, `icon`, `highlight`). **Avoid repeating 4 identical KpiCards at the top of every page.**
- `StateBanner.tsx`: `tone` (`info`, `warning`, `error`, `success`, `offline`), `title`, `description`, `action`.
- `ServiceUnavailableState.tsx`: Graceful fallback card for disconnected/pending backend modules (`orders`, `ticket_details`, `booking_details`, `scan_history`, `manual_verification`, `notifications`, `scanner`).
- `StaffAssignmentSheet.tsx`: Dialog for assigning/removing Gate Staff on events or assigning events to a member.
- `VerificationOutcomeCard.tsx`: Scanner / Manual lookup verification result panel + entry-count confirmation stepper.
- `src/components/creation/TicketCategoryForm.tsx`: Single/Multiple ticket category editor used inside `ZoneCreationPage`.
