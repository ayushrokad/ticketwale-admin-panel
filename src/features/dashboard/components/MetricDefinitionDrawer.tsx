import { AlertCircle } from 'lucide-react';
import { DetailDrawer } from '@/components/ui/DetailDrawer';
import { METRIC_REGISTRY } from '@/data/metricRegistry';

export function MetricDefinitionDrawer({
  metricId,
  onClose,
}: {
  metricId: string | null;
  onClose: () => void;
}) {
  const metricSpec = metricId ? METRIC_REGISTRY[metricId] : null;

  return (
    <DetailDrawer
      open={Boolean(metricSpec)}
      title={metricSpec?.name ?? 'Metric Definition'}
      subtitle="Dashboard KPI Governance Specification"
      onClose={onClose}
    >
      {metricSpec && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
          <div className="mini-stat">
            <span className="type-footnote">Formula</span>
            <span className="mono type-footnote" style={{ color: 'var(--text-primary)' }}>
              {metricSpec.formula}
            </span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Date Basis</span>
            <span>{metricSpec.dateBasis}</span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Currency</span>
            <span>{metricSpec.currency}</span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Collection Model</span>
            <span>{metricSpec.collectionModel}</span>
          </div>
          <div className="mini-stat">
            <span className="type-footnote">Update Frequency</span>
            <span>{metricSpec.updateFrequency}</span>
          </div>
          <div className="tw-recessed" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
            <AlertCircle size={16} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
            <div>
              <div className="type-callout" style={{ color: 'var(--text-primary)' }}>
                Notes &amp; Exclusions
              </div>
              <p className="type-footnote">{metricSpec.limitations}</p>
            </div>
          </div>
        </div>
      )}
    </DetailDrawer>
  );
}
