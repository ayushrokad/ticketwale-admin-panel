import type { CurrencyCode } from '../types/dashboard';

export function formatCurrency(amount: number, currency: CurrencyCode, compact = false): string {
  const locale = currency === 'INR' ? 'en-IN' : 'en-US';
  if (compact && currency === 'INR') {
    const abs = Math.abs(amount);
    const sign = amount < 0 ? '-' : '';
    if (abs >= 10000000) return `${sign}₹${(abs / 10000000).toFixed(2)}Cr`;
    if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(2)}L`;
    if (abs >= 1000) return `${sign}₹${(abs / 1000).toFixed(1)}K`;
  }
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: amount === 0 ? 0 : undefined,
    maximumFractionDigits: compact || amount === 0 ? 0 : 2,
    notation: compact && currency !== 'INR' ? 'compact' : 'standard',
  }).format(amount);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(n);
}

export function computePercentDelta(current: number, previous: number | null | undefined): number | null {
  if (previous === null || previous === undefined || previous === 0) return null;
  return Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1));
}

export function formatDateShort(iso: string | null | undefined, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone,
  }).format(d);
}

export function formatTimeShort(iso: string | null | undefined, timeZone = 'Asia/Kolkata'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone,
  }).format(d);
}

export function formatScheduleWindow(
  startIso: string | null | undefined,
  endIso: string | null | undefined,
  timeZone = 'Asia/Kolkata'
): { dateLabel: string; rangeLabel: string; fullTimestampTitle: string } {
  const startDate = formatDateShort(startIso, timeZone);
  const startTime = formatTimeShort(startIso, timeZone);
  const endDate = formatDateShort(endIso, timeZone);
  const endTime = formatTimeShort(endIso, timeZone);

  if (!startIso) {
    return { dateLabel: '—', rangeLabel: 'Schedule pending', fullTimestampTitle: '' };
  }

  const sameDay = startDate === endDate || !endIso;
  const rangeLabel = endIso
    ? sameDay
      ? `${startTime} – ${endTime}`
      : `${startTime} – ${endDate}, ${endTime}`
    : startTime;

  return {
    dateLabel: startDate,
    rangeLabel: `${rangeLabel} IST`,
    fullTimestampTitle: `${startIso}${endIso ? ` → ${endIso}` : ''} (${timeZone})`,
  };
}
