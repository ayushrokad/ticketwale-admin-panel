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
