# Design System Integration — COSS UI + shadcn/ui + Ticketwale Tokens

- **Light Theme Only:** `src/main.tsx` locks `document.documentElement` to `data-theme="light"`.
- **Token Binding:** All Base UI primitives (`DetailDrawer`, `FilterDrawer`, `ConfirmDialog`, `CommandPaletteModal`, `Accordion`, `Tooltip`, `Checkbox`, `Switch`, `RadioGroup`, `SegmentedControl`) and Recharts visualizations (`ChartContainer`, `ChartTooltipContent`, `ChartLegendContent`) consume Ticketwale CSS variables from `design-system/tokens.css` (`--bg-surface`, `--bg-raised`, `--border-subtle`, `--focus-ring`, `--chart-gmv`, `--chart-collected`, `--chart-payable`, `--chart-revenue`).
- **Sample Data Separation:** `Topbar.tsx` shows a subtle `Sample Data` status badge strictly in `import.meta.env.DEV` without `VITE_API_BASE_URL`, while production `dist/` bundles tree-shake `localPreviewDataset.ts` completely (`0` matches verified).
