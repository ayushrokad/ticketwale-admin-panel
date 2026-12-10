import type { StatusTone } from '../components/ui/StatusBadge';

export type StatusModule =
  | 'event'
  | 'organization'
  | 'booking'
  | 'payment'
  | 'ticket'
  | 'refund'
  | 'payout'
  | 'settlement'
  | 'gate'
  | 'customer'
  | 'team'
  | 'support'
  | 'notification'
  | 'alert'
  | 'report'
  | 'role'
  | 'collectionModel';

export interface StatusDefinition {
  label: string;
  tone: StatusTone;
  semanticMeaning: string;
}

export const STATUS_REGISTRY: Record<StatusModule, Record<string, StatusDefinition>> = {
  event: {
    ongoing: { label: 'Ongoing', tone: 'teal', semanticMeaning: 'Currently taking place live' },
    published: { label: 'Published', tone: 'success', semanticMeaning: 'Published and live for ticket sales' },
    upcoming: { label: 'Upcoming', tone: 'info', semanticMeaning: 'Scheduled for future date' },
    completed: { label: 'Completed', tone: 'neutral', semanticMeaning: 'Finished event' },
    draft: { label: 'Draft', tone: 'neutral', semanticMeaning: 'Unpublished draft' },
    paused: { label: 'Paused', tone: 'orange', semanticMeaning: 'Temporarily paused' },
    cancelled: { label: 'Cancelled', tone: 'danger', semanticMeaning: 'Cancelled event' },
  },
  organization: {
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Operational organizer account' },
    configured: { label: 'Configured', tone: 'success', semanticMeaning: 'Payment & commission setup complete' },
    'needs configuration': { label: 'Needs Configuration', tone: 'warning', semanticMeaning: 'Setup required before payouts' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Awaiting KYC review' },
    inactive: { label: 'Inactive', tone: 'neutral', semanticMeaning: 'Inactive account' },
    suspended: { label: 'Suspended', tone: 'danger', semanticMeaning: 'Suspended account' },
  },
  booking: {
    confirmed: { label: 'Confirmed', tone: 'success', semanticMeaning: 'Booking confirmed' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Awaiting payment confirmation' },
    'pending verification': { label: 'Pending Verification', tone: 'warning', semanticMeaning: 'Gateway webhook verification pending' },
    'partially refunded': { label: 'Partially Refunded', tone: 'warning', semanticMeaning: 'Partial refund issued' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Booking failed' },
    cancelled: { label: 'Cancelled', tone: 'danger', semanticMeaning: 'Booking cancelled' },
    refunded: { label: 'Refunded', tone: 'danger', semanticMeaning: 'Booking fully refunded' },
  },
  payment: {
    'verified paid': { label: 'Verified Paid', tone: 'success', semanticMeaning: 'Payment captured and verified' },
    'verified captured': { label: 'Verified Captured', tone: 'success', semanticMeaning: 'Funds captured by gateway' },
    matched: { label: 'Matched', tone: 'success', semanticMeaning: 'Reconciliation matched' },
    reconciled: { label: 'Reconciled', tone: 'success', semanticMeaning: 'Ledger reconciled' },
    reviewed: { label: 'Reviewed', tone: 'success', semanticMeaning: 'Variance reviewed' },
    processing: { label: 'Processing', tone: 'info', semanticMeaning: 'Gateway transaction in progress' },
    'pending verification': { label: 'Pending Verification', tone: 'warning', semanticMeaning: 'Awaiting gateway confirmation' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Pending completion' },
    unreconciled: { label: 'Unreconciled', tone: 'warning', semanticMeaning: 'Pending ledger match' },
    variance: { label: 'Variance', tone: 'danger', semanticMeaning: 'Settlement discrepancy detected' },
    'variance flagged': { label: 'Variance Flagged', tone: 'danger', semanticMeaning: 'Discrepancy requires finance investigation' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Payment failed' },
    refunded: { label: 'Refunded', tone: 'danger', semanticMeaning: 'Payment reversed' },
  },
  ticket: {
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Zone or allocation active' },
    'on sale': { label: 'On Sale', tone: 'success', semanticMeaning: 'Available for purchase' },
    valid: { label: 'Valid', tone: 'success', semanticMeaning: 'Valid unused ticket' },
    used: { label: 'Checked In', tone: 'success', semanticMeaning: 'Ticket scanned and checked in at venue gate' },
    'checked in': { label: 'Checked In', tone: 'success', semanticMeaning: 'Scanned at venue gate' },
    'server synced': { label: 'Server Synced', tone: 'success', semanticMeaning: 'Synced to cloud validation server' },
    'not checked in': { label: 'Not Checked In', tone: 'neutral', semanticMeaning: 'Eligible for entry' },
    assigned: { label: 'Assigned', tone: 'info', semanticMeaning: 'Complimentary allocation assigned' },
    returned: { label: 'Returned', tone: 'neutral', semanticMeaning: 'Complimentary stock returned' },
    reverted: { label: 'Reverted', tone: 'neutral', semanticMeaning: 'Complimentary allocation reverted' },
    closed: { label: 'Closed', tone: 'neutral', semanticMeaning: 'Sales window closed' },
    reserved: { label: 'Reserved', tone: 'orange', semanticMeaning: 'Held inventory' },
    'low inventory': { label: 'Low Inventory', tone: 'orange', semanticMeaning: 'Remaining inventory below threshold' },
    paused: { label: 'Paused', tone: 'orange', semanticMeaning: 'Sales paused' },
    'partially returned': { label: 'Partially Returned', tone: 'orange', semanticMeaning: 'Some complimentary stock returned' },
    partially_returned: { label: 'Partially Returned', tone: 'orange', semanticMeaning: 'Some complimentary stock returned' },
    transferred: { label: 'Transferred', tone: 'orange', semanticMeaning: 'Ticket transferred to new holder' },
    'local device': { label: 'Local Device', tone: 'orange', semanticMeaning: 'Pending cloud sync' },
    'sold out': { label: 'Sold Out', tone: 'danger', semanticMeaning: 'Zero tickets remaining' },
    anomaly: { label: 'Anomaly', tone: 'danger', semanticMeaning: 'Negative inventory discrepancy' },
    expired: { label: 'Expired', tone: 'danger', semanticMeaning: 'Pass validity window expired' },
    cancelled: { label: 'Cancelled', tone: 'danger', semanticMeaning: 'Ticket voided' },
    refunded: { label: 'Refunded', tone: 'danger', semanticMeaning: 'Ticket refunded and invalidated' },
    invalidated: { label: 'Invalidated', tone: 'danger', semanticMeaning: 'Blocked from gate entry' },
  },
  refund: {
    completed: { label: 'Completed', tone: 'success', semanticMeaning: 'Refund settled to customer' },
    approved: { label: 'Approved', tone: 'success', semanticMeaning: 'Refund approved for disbursement' },
    processing: { label: 'Processing', tone: 'info', semanticMeaning: 'Gateway refund executing' },
    requested: { label: 'Requested', tone: 'warning', semanticMeaning: 'Refund requested' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Awaiting review' },
    'pending gateway': { label: 'Pending Gateway', tone: 'warning', semanticMeaning: 'Awaiting bank settlement' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Refund attempt failed' },
    rejected: { label: 'Rejected', tone: 'danger', semanticMeaning: 'Refund request rejected' },
  },
  payout: {
    completed: { label: 'Completed', tone: 'success', semanticMeaning: 'Disbursed to organizer' },
    scheduled: { label: 'Scheduled', tone: 'info', semanticMeaning: 'Scheduled in payout queue' },
    processing: { label: 'Processing', tone: 'info', semanticMeaning: 'Bank transfer in progress' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Awaiting disbursement window' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Payout transfer failed' },
  },
  settlement: {
    settled: { label: 'Settled', tone: 'success', semanticMeaning: 'Settlement finalized' },
    completed: { label: 'Completed', tone: 'success', semanticMeaning: 'Settlement completed' },
    'in review': { label: 'In Review', tone: 'warning', semanticMeaning: 'Under finance review' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Awaiting batch settlement' },
    'variance flagged': { label: 'Variance Flagged', tone: 'danger', semanticMeaning: 'Settlement variance detected' },
  },
  gate: {
    valid: { label: 'valid', tone: 'success', semanticMeaning: 'Ticket validated at gate' },
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Scanner active' },
    assigned: { label: 'Assigned', tone: 'success', semanticMeaning: 'Assigned to event gate' },
    used: { label: 'used', tone: 'orange', semanticMeaning: 'Already scanned once (duplicate attempt)' },
    unassigned: { label: 'Unassigned', tone: 'neutral', semanticMeaning: 'Not assigned to an active gate' },
    inactive: { label: 'Inactive', tone: 'neutral', semanticMeaning: 'Account inactive' },
    invalid: { label: 'invalid', tone: 'danger', semanticMeaning: 'Invalid QR code' },
    cancelled: { label: 'cancelled', tone: 'danger', semanticMeaning: 'Ticket cancelled' },
    refunded: { label: 'refunded', tone: 'danger', semanticMeaning: 'Ticket refunded' },
    'not-found': { label: 'not-found', tone: 'danger', semanticMeaning: 'Reference missing' },
    'wrong-event': { label: 'wrong-event', tone: 'danger', semanticMeaning: 'Presented at wrong event' },
    expired: { label: 'expired', tone: 'danger', semanticMeaning: 'Pass expired' },
    suspended: { label: 'Suspended', tone: 'danger', semanticMeaning: 'Gate access revoked' },
  },
  customer: {
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Active customer account' },
    returning: { label: 'Returning', tone: 'success', semanticMeaning: 'Repeat purchaser' },
    'first-time': { label: 'First-Time', tone: 'info', semanticMeaning: 'New first-time buyer' },
    inactive: { label: 'Inactive', tone: 'neutral', semanticMeaning: 'Inactive account' },
    suspended: { label: 'Suspended', tone: 'danger', semanticMeaning: 'Suspended account' },
  },
  team: {
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Active internal team member' },
    'pending invitation': { label: 'Pending Invitation', tone: 'warning', semanticMeaning: 'Invitation sent, pending acceptance' },
    inactive: { label: 'Inactive', tone: 'neutral', semanticMeaning: 'Deactivated team account' },
    suspended: { label: 'Suspended', tone: 'danger', semanticMeaning: 'Account suspended by administrator' },
  },
  support: {
    open: { label: 'Open', tone: 'info', semanticMeaning: 'New open conversation' },
    normal: { label: 'Normal', tone: 'info', semanticMeaning: 'Standard priority' },
    'waiting response': { label: 'Waiting Response', tone: 'warning', semanticMeaning: 'Awaiting customer or organizer reply' },
    unassigned: { label: 'Unassigned', tone: 'warning', semanticMeaning: 'Needs agent assignment' },
    low: { label: 'Low', tone: 'neutral', semanticMeaning: 'Low priority' },
    resolved: { label: 'Resolved', tone: 'success', semanticMeaning: 'Issue resolved' },
    high: { label: 'High', tone: 'danger', semanticMeaning: 'High priority escalation' },
    urgent: { label: 'Urgent', tone: 'danger', semanticMeaning: 'Urgent SLA risk' },
    escalated: { label: 'Escalated', tone: 'danger', semanticMeaning: 'Escalated conversation' },
  },
  notification: {
    delivered: { label: 'Delivered', tone: 'success', semanticMeaning: 'Confirmed delivery to recipient' },
    sent: { label: 'Sent', tone: 'info', semanticMeaning: 'Dispatched by provider' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Queued for dispatch' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Delivery failed' },
  },
  alert: {
    critical: { label: 'Critical', tone: 'danger', semanticMeaning: 'Immediate intervention required' },
    high: { label: 'High', tone: 'danger', semanticMeaning: 'High severity issue' },
    open: { label: 'Open', tone: 'danger', semanticMeaning: 'Active unresolved alert' },
    warning: { label: 'Warning', tone: 'orange', semanticMeaning: 'Requires monitoring' },
    acknowledged: { label: 'Acknowledged', tone: 'warning', semanticMeaning: 'Seen by admin' },
    investigating: { label: 'Investigating', tone: 'warning', semanticMeaning: 'Root cause analysis active' },
    reopened: { label: 'Reopened', tone: 'warning', semanticMeaning: 'Alert re-triggered' },
    info: { label: 'Info', tone: 'info', semanticMeaning: 'Informational signal' },
    resolved: { label: 'Resolved', tone: 'success', semanticMeaning: 'Alert closed' },
  },
  report: {
    ready: { label: 'Ready', tone: 'success', semanticMeaning: 'Export file ready to download' },
    completed: { label: 'Completed', tone: 'success', semanticMeaning: 'Report generation completed' },
    processing: { label: 'Processing', tone: 'info', semanticMeaning: 'Report compilation in progress' },
    pending: { label: 'Pending', tone: 'warning', semanticMeaning: 'Queued report job' },
    failed: { label: 'Failed', tone: 'danger', semanticMeaning: 'Report generation failed' },
    expired: { label: 'Expired', tone: 'danger', semanticMeaning: 'Download link expired' },
  },
  role: {
    active: { label: 'Active', tone: 'success', semanticMeaning: 'Role enabled' },
    system: { label: 'System', tone: 'info', semanticMeaning: 'Built-in protected role' },
    custom: { label: 'Custom', tone: 'neutral', semanticMeaning: 'Tenant-configured role' },
    inactive: { label: 'Inactive', tone: 'neutral', semanticMeaning: 'Role disabled' },
  },
  collectionModel: {
    platform: { label: 'Platform (A)', tone: 'info', semanticMeaning: 'Platform collects & settles funds' },
    'platform (a)': { label: 'Platform (A)', tone: 'info', semanticMeaning: 'Platform collects & settles funds' },
    organizer: { label: 'Organizer (B)', tone: 'neutral', semanticMeaning: 'Direct organizer collection' },
    'organizer (b)': { label: 'Organizer (B)', tone: 'neutral', semanticMeaning: 'Direct organizer collection' },
    'event override': { label: 'Event Override', tone: 'warning', semanticMeaning: 'Event overrides organization default' },
    inherited: { label: 'Inherited', tone: 'info', semanticMeaning: 'Inherited from organization default' },
  },
};

export function resolveModuleStatus(
  module: StatusModule,
  value: string | null | undefined
): StatusDefinition {
  if (!value) {
    return { label: 'Unknown', tone: 'neutral', semanticMeaning: 'Status unavailable' };
  }
  const normalized = value.trim().toLowerCase();
  if (normalized.includes('anomaly')) {
    return { label: value, tone: 'danger', semanticMeaning: 'Anomaly detected' };
  }
  const entry = STATUS_REGISTRY[module]?.[normalized];
  if (entry) return entry;
  return {
    label: value,
    tone: resolveGlobalFallbackTone(normalized),
    semanticMeaning: 'Derived semantic status',
  };
}

export function resolveGlobalFallbackTone(normalized: string): StatusTone {
  if (normalized === 'open') return STATUS_REGISTRY.alert.open.tone;
  for (const mod of Object.keys(STATUS_REGISTRY) as StatusModule[]) {
    // Prioritize alert meaning for bare "open" to preserve alert invariants, while event "completed" stays neutral if checked explicitly
    if (mod === 'event' && normalized === 'completed') continue;
    const match = STATUS_REGISTRY[mod][normalized];
    if (match) return match.tone;
  }
  return 'neutral';
}
