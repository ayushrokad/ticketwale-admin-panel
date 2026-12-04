# Chart System Specification — shadcn/ui + Recharts v3

- **Core Primitives (`src/components/ui/chart.tsx`):** `ChartConfig`, `ChartContainer` (`ResponsiveContainer` with `initialDimension={{ width: 560, height: minHeight }}` for SSR/jsdom compatibility), `ChartTooltip`, `ChartTooltipContent`, `ChartLegend`, and `ChartLegendContent`.
- **Migrated Charts:**
  - `MultiLineFinancialChart.tsx`: Recharts `LineChart` with distinct series for `GMV` (`--chart-gmv`), `Platform-Collected Cash` (`--chart-collected`), and `Organizer-Collected Value` (`--chart-payable`), interactive tooltips, and currency-formatted axes.
  - `BookingStatusBarChart.tsx`: Recharts horizontal `BarChart` with semantic status cell fills (`Confirmed`, `Pending Verification`, `Refunded`, `Cancelled`, `Failed`) paired with tabular `StatusBadge` summaries.
  - `RankedComparisonBars.tsx`: Recharts horizontal `BarChart` supporting top events/organizations and preserving negative inventory anomalies in danger tone.
- **Data-Table Fallback:** Preserved inside `ChartCard.tsx` using Base UI `Tabs`-backed `SegmentedControl` (`Chart` / `Data table`).
