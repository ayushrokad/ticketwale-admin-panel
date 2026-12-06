# Main Dashboard (`/dashboard`)
- **Purpose:** Executive platform overview answering platform health, volume, and immediate action items in seconds.
- **Sections:** Primary Executive KPIs (`Total Bookings`, `Tickets Sold`, `Active Events`, `Gross Merchandise Value`), Platform Ecosystem KPIs (`Total Organizers`, `Active Organizers`, `Total Customers`, `Active Customers`), `Performance Over Time` (GMV / Bookings / Tickets Sold with Chart/Data table toggle), `Needs Attention`, `Today's Check-ins`, `Top Performing Events`, and `Recent Activity`.
- **Data Sources:** `dashboardAdapter.ts` (`/financials`, `/orders`, `/inventory`, `/gates`, `/activity`, `/organizations`, `/customers`) or `localPreviewDataset.ts`.
