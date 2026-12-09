import { HelpCircle } from 'lucide-react';
import { MotionCard } from '../motion';
import { StatusBadge } from './StatusBadge';
import { Tooltip } from './Tooltip';

export interface SimpleKpiMetric {
  id: string;
  label: string;
  value: string | null;
  sublabel?: string;
  tooltip?: string;
  status: 'ready' | 'unavailable' | 'restricted' | 'error';
}

export function SummaryKpiGrid({ metrics }: { metrics: SimpleKpiMetric[] }) {
  return (
    <div className="kpi-grid-4">
      {metrics.map((m) => (
        <MotionCard key={m.id}>
          <div className="kpi-card-top">
            {m.tooltip ? (
              <Tooltip content={m.tooltip}>
                <button
                  type="button"
                  className="kpi-label-btn"
                  aria-label={`Metric definition for ${m.label}`}
                >
                  <span>{m.label}</span>
                  <HelpCircle size={13} strokeWidth={1.5} aria-hidden="true" />
                </button>
              </Tooltip>
            ) : (
              <span className="type-callout" style={{ fontWeight: 500 }}>
                {m.label}
              </span>
            )}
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
        </MotionCard>
      ))}
    </div>
  );
}
