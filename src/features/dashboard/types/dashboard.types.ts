import { formatDateShort, formatTimeShort } from '@/utils/formatters';

export const PRIMARY_KPI_ORDER = [
  'total_bookings',
  'tickets_sold',
  'active_events',
  'gmv',
] as const;

export const SECONDARY_KPI_ORDER = [
  'total_organizations',
  'active_organizations',
  'total_customers',
  'active_customers',
] as const;

export interface AttentionItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  actionLabel: string;
  to: string;
}

export function formatReadableTimestamp(raw: string): string {
  if (!raw) return '—';
  if (!raw.includes('T')) return raw;
  const datePart = formatDateShort(raw).replace(/\s+\d{4}$/, '');
  const timePart = formatTimeShort(raw);
  return timePart ? `${datePart} · ${timePart}` : datePart;
}
