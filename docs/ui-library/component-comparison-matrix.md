# Component Comparison Matrix — Ticketwale vs COSS UI vs shadcn/ui

| Component | Previous Ticketwale | COSS UI (`@base-ui/react`) | shadcn/ui | Selected Implementation |
| :--- | :--- | :--- | :--- | :--- |
| **Chart System** | Custom static inline SVG / divs | No dedicated chart | Recharts v3 `ChartContainer` | **shadcn/ui Chart + Recharts (`chart.tsx`)** |
| **DetailDrawer & FilterDrawer** | Custom `keydown` + manual body scroll lock | Base UI `Dialog` | Dialog / Sheet | **Base UI `Dialog` (`DetailDrawer.tsx`, `FilterDrawer.tsx`)** |
| **ConfirmDialog** | Custom `role="dialog"` | Base UI `AlertDialog` | AlertDialog | **Base UI `AlertDialog` (`ConfirmDialog.tsx`)** |
| **CommandPaletteModal** | Custom backdrop wrapper | Base UI `Dialog` | Command / Dialog | **Base UI `Dialog` (`Modal.tsx`)** |
| **Checkbox & Switch** | Custom native `<input>` / `<button>` | Base UI `Checkbox` & `Switch` | Checkbox & Switch | **Base UI `Checkbox` & `Switch`** |
| **RadioGroup & SegmentedControl** | Manual `<button>` state | Base UI `RadioGroup` & `Tabs` | RadioGroup & Tabs | **Base UI `RadioGroup` & `Tabs`** |
| **Accordion** | None | Base UI `Accordion` | Accordion | **Base UI `Accordion` (`Accordion.tsx`)** |
| **Tooltip** | Title attribute / custom CSS | Base UI `Tooltip` | Tooltip | **Base UI `Tooltip` (`Tooltip.tsx`)** |
| **KpiCard & StatusBadge** | Ticketwale custom business logic | Styled primitives | Card / Badge | **Retained custom with Ticketwale tokens** |
