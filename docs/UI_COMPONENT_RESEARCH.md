# UI Component Research — Ticketwale Super Admin

**Scope:** All 16 Super Admin pages (`Light theme only`)  
**Existing Stack:** React 19.1.0, React Router 7.5.0, TypeScript 5.8.3, Vite 6.3.5, `lucide-react` 0.511.0, `@fontsource-variable/google-sans-flex`, `@fontsource/jetbrains-mono`.

---

## 1. Reference Libraries & Patterns Evaluated

| Category | Reference | URL | Key Patterns Inspected | Fit for Ticketwale |
| :--- | :--- | :--- | :--- | :--- |
| **Foundation Primitives** | shadcn/ui | https://ui.shadcn.com/ | Composable, unstyled-first primitives, keyboard focus rings, ARIA roles | **Adopt pattern** (implemented natively in `src/components/ui/`) |
| **Forms & Controls** | Origin UI | https://originui.com/ | Clean input heights, subtle borders, clear focus rings, inline search clear button | **Adopt pattern** (`src/components/ui/controls/*`) |
| **Enterprise Tables & Flows** | Ant Design | https://ant.design/ | Dense data tables, column sorting, pagination, bulk selection, status tags | **Adapt behaviour** (`DataTable.tsx`, `Pagination.tsx`) |
| **Analytics & KPIs** | Tremor | https://www.tremor.so/ | KPI cards with delta badges, chart containers, tabular numerals | **Adapt pattern** (`KpiCard.tsx`, `ChartCard.tsx`) |
| **Charts** | Recharts | https://recharts.org/ | Responsive SVG charts, tooltips, legends, stacked/area series | **Adapt pattern** (custom lightweight SVG charts in `ChartCard.tsx`) |
| **Drawers & Sheets** | Vaul | https://vaul.emilkowal.ski/ | Right-side/bottom sheet focus trapping, backdrop, escape-to-close | **Adapt behaviour** (`FilterDrawer.tsx`, `DetailDrawer.tsx`) |
| **Notifications** | Sonner | https://sonner.emilkowalski.com/ | Non-blocking toast stack, semantic tones, auto-dismiss | **Adapt pattern** (`Toast.tsx`) |
| **Command Search** | cmdk | https://cmdk.paco.me/ | Global `Ctrl+K` / `/` search palette, grouped results, keyboard navigation | **Adapt pattern** (`Topbar.tsx` global search) |
| **Icons** | Lucide | https://lucide.dev/ | Consistent 1.75px–2px stroke, 16px/20px sizing, tree-shakable | **Adopted** (`lucide-react`) |
| **Product UX Inspiration** | Mobbin | https://mobbin.com/ | Real-world filter drawers, detail drawers, empty states | **Reference only** |

---

## 2. Key Behavioural Findings
- **Single Unified Component Family:** Installing multiple overlapping UI libraries (e.g., Material UI + Ant Design + Chakra) introduces conflicting CSS resets, bundle bloat, and inconsistent focus/hover states. Keeping one native component system in `src/components/ui/` ensures 100% visual and behavioural consistency.
- **Apple HIG / Origin UI Form Controls:** Native `<select>` elements look inconsistent across Windows/macOS. Custom `SelectField`, `MultiSelect`, `DatePicker`, `DateRangePicker`, `Checkbox`, `RadioGroup`, `Switch`, and `SearchField` provide uniform height (`36px`), radius (`8px`), and focus rings.
- **Filter Drawer over Permanent Filter Bars:** Moving multi-field filters into a right-side `FilterDrawer` with `AppliedFilterChip` pills maximizes above-the-fold analytics space across all 16 pages.
