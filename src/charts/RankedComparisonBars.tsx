import { formatNumber } from '../utils/formatters';

export interface RankedBarItem {
  label: string;
  secondaryLabel?: string;
  value: number;
  max: number;
  displayValue: string;
  alert?: boolean;
}

export function RankedComparisonBars({ items }: { items: RankedBarItem[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {items.map((item) => {
        const pct = item.max > 0 ? Math.min(100, Math.max(2, (item.value / item.max) * 100)) : 0;
        return (
          <div key={item.label} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <span className="type-callout" style={{ color: 'var(--text-primary)' }}>
                {item.label}
                {item.secondaryLabel && (
                  <span className="type-footnote" style={{ marginLeft: 'var(--space-2)' }}>{item.secondaryLabel}</span>
                )}
              </span>
              <span className="type-footnote tabular" style={{ color: item.alert ? 'var(--status-danger-text)' : 'var(--text-primary)', fontWeight: 600 }}>
                {item.displayValue}
              </span>
            </div>
            <div className="bar-track" aria-hidden="true">
              <div className={`bar-fill ${item.alert ? 'danger' : ''}`} style={{ width: `${pct}%` }} />
            </div>
            {item.value < 0 && (
              <span className="type-footnote tabular" style={{ color: 'var(--status-danger-text)' }}>
                Inventory anomaly: {formatNumber(item.value)} remaining (preserved verbatim)
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
