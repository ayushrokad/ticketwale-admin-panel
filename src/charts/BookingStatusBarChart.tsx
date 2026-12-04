import type { BookingStatusSlice, CurrencyCode } from '../types/dashboard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { formatCurrency, formatNumber } from '../utils/formatters';

export function BookingStatusBarChart({
  slices,
  currency,
}: {
  slices: BookingStatusSlice[];
  currency: CurrencyCode;
}) {
  const total = Math.max(1, slices.reduce((a, s) => a + s.count, 0));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {slices.map((s) => {
        const pct = ((s.count / total) * 100).toFixed(1);
        return (
          <div key={s.status} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <StatusBadge tone={s.tone} label={s.status} />
              <span className="type-footnote tabular" style={{ color: 'var(--text-primary)' }}>
                {formatNumber(s.count)} ({pct}%) · {formatCurrency(s.value, currency, true)}
              </span>
            </div>
            <div className="bar-track" aria-hidden="true">
              <div
                className={`bar-fill ${s.tone === 'danger' ? 'danger' : s.tone === 'info' ? 'info' : ''}`}
                style={{ width: `${Math.min(100, Number(pct))}%` }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
