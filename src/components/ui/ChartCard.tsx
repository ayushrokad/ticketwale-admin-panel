import React, { useState } from 'react';
import { EmptyState, ErrorState, UnavailableState } from './StateViews';
import { SegmentedControl } from './controls/SegmentedControl';

interface ChartCardProps {
  title: string;
  summary: string;
  badge?: React.ReactNode;
  headerControls?: React.ReactNode;
  status: 'ready' | 'empty' | 'unavailable' | 'error';
  unavailableReason?: string;
  emptyReason?: string;
  errorMessage?: string;
  onRetry?: () => void;
  onInspectSpec?: () => void;
  chartView: React.ReactNode;
  tableView: React.ReactNode;
}

/**
 * Shared accessible chart container enforcing:
 * - Preserved chart card & heading even when empty/unavailable
 * - Shared SegmentedControl for Chart / Data table switching
 * - Distinct Empty, Unavailable, and Error + Retry states
 */
export function ChartCard({
  title,
  summary,
  badge,
  headerControls,
  status,
  unavailableReason = 'No connected data source for this chart yet.',
  emptyReason = 'No chart data available for this period.',
  errorMessage = 'Failed to load chart data.',
  onRetry,
  onInspectSpec,
  chartView,
  tableView,
}: ChartCardProps) {
  const [mode, setMode] = useState<'chart' | 'table'>('chart');

  return (
    <section className="tw-card">
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
            <h3 className="type-headline">{title}</h3>
            {badge}
          </div>
          <p className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{summary}</p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 'var(--space-2)' }}>
          {headerControls}
          {status === 'ready' && (
            <SegmentedControl<'chart' | 'table'>
              value={mode}
              ariaLabel={`${title} display mode`}
              onChange={setMode}
              options={[
                { value: 'chart', label: 'Chart' },
                { value: 'table', label: 'Data table' },
              ]}
            />
          )}
        </div>
      </div>

      {status === 'error' ? (
        <ErrorState title={`${title} failed to load`} message={errorMessage} onRetry={onRetry} />
      ) : status === 'unavailable' ? (
        <UnavailableState
          title="No data source connected"
          reason={unavailableReason}
          onInspectSpec={onInspectSpec}
        />
      ) : status === 'empty' ? (
        <EmptyState title="No chart data available" description={emptyReason} />
      ) : mode === 'chart' ? (
        <div style={{ minWidth: 0, maxWidth: '100%', overflowX: 'auto' }}>{chartView}</div>
      ) : (
        <div className="tw-table-wrap" style={{ minWidth: 0, maxWidth: '100%' }}>{tableView}</div>
      )}
    </section>
  );
}
