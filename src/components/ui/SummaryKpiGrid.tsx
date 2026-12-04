import { StatusBadge } from './StatusBadge';

export interface SimpleKpiMetric {
  id: string;
  label: string;
  value: string | null;
  sublabel?: string;
  status: 'ready' | 'unavailable' | 'restricted' | 'error';
}

export function SummaryKpiGrid({ metrics }: { metrics: SimpleKpiMetric[] }) {
  return (
    <div className="kpi-grid-4">
      {metrics.map((m) => (
        <article key={m.id} className="tw-card">
          <div className="kpi-card-top">
            <span className="type-callout" style={{ fontWeight: 500 }}>{m.label}</span>
            {m.status === 'unavailable' && <StatusBadge tone="neutral" label="Unavailable" />}
            {m.status === 'restricted' && <StatusBadge tone="neutral" label="Restricted" />}
            {m.status === 'error' && <StatusBadge tone="danger" label="Error" />}
          </div>
          <div className="type-kpi">
            {m.status === 'restricted' ? '••••' : m.status === 'ready' && m.value !== null ? m.value : '—'}
          </div>
          <div className="kpi-delta-row">
            <span className="type-footnote">
              {m.sublabel ??
                (m.status === 'restricted'
                  ? 'Role restricted'
                  : m.status === 'unavailable'
                    ? 'No live data source'
                    : m.status === 'error'
                      ? 'Failed to load metric'
                      : 'Derived from records')}
            </span>
          </div>
        </article>
      ))}
    </div>
  );
}
