# Semantic Status Color Matrix

All statuses render through `StatusBadge.tsx` with non-color shape markers (`circle` for success/info, `hollow ring` for warning, `diamond` for danger, `bar` for neutral) and tokens from `design-system/tokens.css`.

| Semantic Category | Badge Tone | Token Foreground / Background | Modules Using Tone |
| :--- | :--- | :--- | :--- |
| **Success** | `success` (Green) | `--status-success-text` / `--status-success-bg` | Ongoing & Published events, Confirmed bookings, Verified Paid/Captured, Completed refunds/payouts/reports, Delivered, Valid scans, Resolved alerts/support |
| **Information** | `info` (Blue) | `--status-info-text` / `--status-info-bg` | Upcoming events, Processing refunds/payments/reports, Scheduled payouts, Sent notifications, Open support conversations, First-Time buyers, Platform (A) collection |
| **Warning** | `warning` (Amber) | `--status-warning-text` / `--status-warning-bg` | Paused events, Pending bookings/payouts/refunds, Low Inventory, Reserved, Duplicate (`used`) scans, Needs Configuration, Event Override, Acknowledged/Investigating alerts |
| **Danger** | `danger` (Red) | `--status-danger-text` / `--status-danger-bg` | Cancelled events, Failed/Refunded bookings, Sold Out, Inventory Anomaly, Variance Flagged, Invalid/Expired gate scans, Suspended accounts, Critical/High/Open alerts |
| **Neutral** | `neutral` (Grey) | `--status-neutral-text` / `--status-neutral-bg` | Completed (finished) & Draft events, Inactive/Unassigned accounts, Organizer (B) collection, Not Checked In, Returned/Closed |
