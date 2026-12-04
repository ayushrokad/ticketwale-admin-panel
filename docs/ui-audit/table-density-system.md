# Table Density System (`DataTable.tsx`)

| Mode | CSS Class | Cell Padding | Default Consumers |
| :--- | :--- | :--- | :--- |
| **Standard** | `.tw-density-standard` | `12px 12px` (`var(--space-3)`) | Events, Organizations, Customers, Bookings, Tickets |
| **Compact** | `.tw-density-compact` | `8px 12px` (`var(--space-2) var(--space-3)`) | Live Activity, Gate Scan History |
| **Comfortable** | `.tw-density-comfortable` | `14px 16px` (`14px var(--space-4)`) | Financial Balances & Settlements |

When `enableColumnChooser` is enabled on a `DataTable`, users can cycle **Standard → Compact → Comfortable** live from the toolbar Density toggle.
