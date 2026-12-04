# Interactive Component Migration Summary

| File | Upgrade Applied |
| :--- | :--- |
| `design-system/components.css` | Added `.tw-card-interactive`, `.tw-card-arrow`, `.tw-row-clickable`, `.tw-row-selected`, `.tw-sort-btn`, and reduced-motion active press states. |
| `src/components/ui/DataTable.tsx` | Added conditional `.tw-row-clickable` & `.tw-row-selected`, `tabIndex=0`, `Enter`/`Space` keyboard handler (ignoring inner interactive elements), and `.tw-sort-btn`. |
| `src/components/ui/KpiCard.tsx` | Added `.tw-card-interactive` on drill-down cards with safe inner-button click guard and `.tw-card-arrow` affordance. |
| `src/pages/TicketsInventoryPage.tsx` | Wired interactive `onRowClick` + `DetailDrawer` on the `Inventory by Event & Zone` table so clicking any event/zone row inspects inventory breakdown. |
