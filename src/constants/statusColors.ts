export type StatusTone =
  | 'success'
  | 'teal'
  | 'info'
  | 'warning'
  | 'orange'
  | 'danger'
  | 'neutral';

export interface StatusColorTokenSpec {
  tone: StatusTone;
  label: string;
  backgroundToken: string;
  textToken: string;
  dotToken: string;
  shapeMarker: string;
  usageGuidance: string;
}

/**
 * Single centralized semantic color definitions referenced by StatusBadge and STATUS_REGISTRY.
 * Guarantees that Ongoing (teal) is never conflated with Upcoming (blue) or Published (green),
 * and Warning/At Risk (orange) is distinct from Pending/Awaiting Action (amber).
 */
export const SEMANTIC_STATUS_COLORS: Record<StatusTone, StatusColorTokenSpec> = {
  success: {
    tone: 'success',
    label: 'Success / Active / Published',
    backgroundToken: 'var(--status-success-bg)',
    textToken: 'var(--status-success-text)',
    dotToken: 'var(--status-success-dot)',
    shapeMarker: 'Filled Circle',
    usageGuidance: 'Published events, active accounts, verified paid/captured, completed settlements/refunds, valid/checked-in tickets',
  },
  teal: {
    tone: 'teal',
    label: 'Ongoing / Live In Progress',
    backgroundToken: 'var(--status-teal-bg)',
    textToken: 'var(--status-teal-text)',
    dotToken: 'var(--status-teal-dot)',
    shapeMarker: 'Live Bullseye Ring',
    usageGuidance: 'Ongoing events currently happening live; visually distinct from Upcoming blue and Published green',
  },
  info: {
    tone: 'info',
    label: 'Scheduled / Processing / Info',
    backgroundToken: 'var(--status-info-bg)',
    textToken: 'var(--status-info-text)',
    dotToken: 'var(--status-info-dot)',
    shapeMarker: 'Filled Circle',
    usageGuidance: 'Upcoming scheduled events, processing transfers/reports, informational notices, assigned allocations',
  },
  warning: {
    tone: 'warning',
    label: 'Pending / Awaiting Action',
    backgroundToken: 'var(--status-warning-bg)',
    textToken: 'var(--status-warning-text)',
    dotToken: 'var(--status-warning-dot)',
    shapeMarker: 'Open Ring',
    usageGuidance: 'Pending approvals/verifications, needs configuration, pending invitation, requested refunds',
  },
  orange: {
    tone: 'orange',
    label: 'Warning / At Risk / Paused',
    backgroundToken: 'var(--status-orange-bg)',
    textToken: 'var(--status-orange-text)',
    dotToken: 'var(--status-orange-dot)',
    shapeMarker: 'Triangle',
    usageGuidance: 'Paused events, low inventory, duplicate scan warnings, held stock, partially returned allocations, escalated warnings',
  },
  danger: {
    tone: 'danger',
    label: 'Failed / Cancelled / Critical / Suspended',
    backgroundToken: 'var(--status-danger-bg)',
    textToken: 'var(--status-danger-text)',
    dotToken: 'var(--status-danger-dot)',
    shapeMarker: 'Rotated Diamond',
    usageGuidance: 'Cancelled events/bookings, failed transactions, suspended/revoked access, negative inventory anomalies, critical alerts',
  },
  neutral: {
    tone: 'neutral',
    label: 'Completed / Draft / Inactive / Unknown',
    backgroundToken: 'var(--status-neutral-bg)',
    textToken: 'var(--status-neutral-text)',
    dotToken: 'var(--status-neutral-dot)',
    shapeMarker: 'Horizontal Dash',
    usageGuidance: 'Completed historical events, unpublished drafts, inactive/unassigned accounts, returned/reverted stock',
  },
};
