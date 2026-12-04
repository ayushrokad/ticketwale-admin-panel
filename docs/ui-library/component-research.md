# COSS UI & shadcn/ui Component Research — Ticketwale Super Admin

**Sources Reviewed:**
- **COSS UI** (`https://coss.com/ui/docs`): Built on `@base-ui/react` (`1.9.0` installed) + CSS token conventions.
- **shadcn/ui** (`https://ui.shadcn.com/docs/components` & `https://ui.shadcn.com/docs/components/chart`): Offers both Base UI & Radix presets, Sidebar/Data Table patterns, and Recharts (`3.11.3` installed) Chart primitives (`ChartContainer`, `ChartConfig`, `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, `ChartLegendContent`).

## Key Findings
1. **Unifying Foundation (`@base-ui/react`):** Both COSS UI and shadcn/ui's modern Base UI preset use `@base-ui/react` for WAI-ARIA compliant `Dialog`, `AlertDialog`, `Tabs`, `Checkbox`, `RadioGroup`, `Switch`, `Accordion`, and `Tooltip`. Adopting `@base-ui/react` as our single behavioral layer eliminates competing overlay/portal or keyboard-navigation implementations.
2. **Charts (`shadcn/ui Chart` + `recharts`):** COSS UI does not ship a dedicated charting primitive in its catalog. shadcn/ui's Recharts v3 `ChartContainer` pattern preserves our custom financial calculations while upgrading line/bar charts with native tooltips, legends, axes, and responsive containers.
