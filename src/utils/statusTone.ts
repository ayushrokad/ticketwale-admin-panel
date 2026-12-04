import type { StatusTone } from '../components/ui/StatusBadge';

const DANGER_TERMS = new Set([
  'failed',
  'critical',
  'high',
  'suspended',
  'cancelled',
  'invalid',
  'invalidated',
  'expired',
  'escalated',
  'open',
  'rejected',
  'not-found',
  'wrong-event',
  'anomaly',
  'variance',
  'variance flagged',
]);

const WARNING_TERMS = new Set([
  'pending',
  'pending verification',
  'pending gateway',
  'pending invitation',
  'processing',
  'requested',
  'acknowledged',
  'investigating',
  'waiting response',
  'reserved',
  'low inventory',
  'partially returned',
  'partially refunded',
  'needs configuration',
  'scheduled',
  'unreconciled',
  'unassigned',
  'reopened',
  'used',
  'local device',
]);

const SUCCESS_TERMS = new Set([
  'active',
  'valid',
  'confirmed',
  'verified paid',
  'verified captured',
  'checked in',
  'delivered',
  'resolved',
  'ready',
  'completed',
  'settled',
  'matched',
  'reviewed',
  'configured',
  'server synced',
  'assigned',
  'on sale',
  'published',
  'reconciled',
]);

const INFO_TERMS = new Set([
  'sent',
  'info',
  'ongoing',
  'upcoming',
  'platform (a)',
  'platform',
  'system',
  'inherited',
]);

export function resolveStatusTone(value: string | null | undefined): StatusTone {
  if (!value) return 'neutral';
  const normalized = value.trim().toLowerCase();
  if (normalized.includes('anomaly')) return 'danger';
  if (DANGER_TERMS.has(normalized)) return 'danger';
  if (WARNING_TERMS.has(normalized)) return 'warning';
  if (SUCCESS_TERMS.has(normalized)) return 'success';
  if (INFO_TERMS.has(normalized)) return 'info';
  return 'neutral';
}
