import { StatusBadge } from './StatusBadge';

export interface TimelineEntry {
  id: string;
  title: string;
  description?: string;
  actor?: string;
  reference?: string;
  timestamp: string;
  tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral';
  statusLabel?: string;
}

export function Timeline({ entries }: { entries: TimelineEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="tw-recessed type-footnote" style={{ textAlign: 'center' }}>
        No timeline events recorded.
      </div>
    );
  }

  return (
    <div className="feed-list">
      {entries.map((entry) => (
        <div key={entry.id} className="feed-item">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <span className="type-callout" style={{ color: 'var(--text-primary)' }}>{entry.title}</span>
              {entry.statusLabel && (
                <StatusBadge tone={entry.tone ?? 'neutral'} label={entry.statusLabel} />
              )}
            </div>
            {entry.description && <p className="type-footnote">{entry.description}</p>}
            {(entry.reference || entry.actor) && (
              <div className="type-footnote">
                {entry.reference && <span className="mono">{entry.reference}</span>}
                {entry.reference && entry.actor ? ' · ' : ''}
                {entry.actor}
              </div>
            )}
          </div>
          <span className="type-footnote tabular" style={{ whiteSpace: 'nowrap' }}>{entry.timestamp}</span>
        </div>
      ))}
    </div>
  );
}
