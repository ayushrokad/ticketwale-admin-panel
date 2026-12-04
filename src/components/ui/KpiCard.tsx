import { ArrowRight, HelpCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import type { KpiValueItem } from '../../types/dashboard';
import { StatusBadge } from './StatusBadge';

interface KpiCardProps {
  item: KpiValueItem;
  onOpenDefinition?: (metricSpecId: string) => void;
  filterQueryString?: string;
  actionLabel?: string;
}

const DRILLDOWN_LABELS: Record<string, string> = {
  '/orders': 'Open Bookings',
  '/bookings': 'Open Bookings',
  '/finance': 'Open Finance',
  '/financial-management': 'Open Finance',
  '/tickets': 'Open Tickets',
  '/organizations': 'Open Organizations',
  '/events': 'Open Events',
  '/customers': 'Open Customers',
  '/gates': 'Open Gates',
  '/gate-operations': 'Open Gates',
};

export function KpiCard({ item, onOpenDefinition, filterQueryString = '', actionLabel }: KpiCardProps) {
  const isReady = item.status === 'ready';
  const isMasked = item.status === 'masked';
  const isPendingRules = item.status === 'pending_rules';
  const isError = item.status === 'error';
  const resolvedPath = item.drilldownPath === '/orders'
    ? '/bookings'
    : item.drilldownPath === '/finance'
      ? '/financial-management'
      : item.drilldownPath === '/gates'
        ? '/gate-operations'
        : item.drilldownPath;
  const navigate = useNavigate();
  const isInteractive = Boolean(resolvedPath);
  const linkText = actionLabel ?? DRILLDOWN_LABELS[item.drilldownPath] ?? 'View module';

  return (
    <article
      className={`tw-card ${isInteractive ? 'tw-card-interactive' : ''}`.trim()}
      onClick={
        isInteractive
          ? (e) => {
              if ((e.target as HTMLElement).closest('button, a')) return;
              navigate(`${resolvedPath}${filterQueryString}`);
            }
          : undefined
      }
    >
      <div className="kpi-card-top">
        {onOpenDefinition ? (
          <button
            type="button"
            className="kpi-label-btn"
            onClick={() => onOpenDefinition(item.metricSpecId)}
            aria-label={`Inspect definition for ${item.label}`}
          >
            <span>{item.label}</span>
            <HelpCircle size={14} strokeWidth={1.5} aria-hidden="true" />
          </button>
        ) : (
          <span className="type-callout" style={{ fontWeight: 500 }}>{item.label}</span>
        )}

        {isPendingRules && <StatusBadge tone="neutral" label="Unavailable" />}
        {item.status === 'unavailable' && <StatusBadge tone="neutral" label="Unavailable" />}
        {isError && <StatusBadge tone="danger" label="Error" />}
        {isMasked && <StatusBadge tone="neutral" label="Restricted" />}
      </div>

      <div>
        <div className="type-kpi">
          {isMasked ? '••••' : isReady && item.valueDisplay !== null ? item.valueDisplay : '—'}
        </div>

        <div style={{ marginTop: 'var(--space-2)', minHeight: 22, display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
          {isReady && item.percentDelta !== null && item.percentDelta !== undefined ? (
            <span
              className="type-footnote tabular"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 'var(--space-1)',
                color: item.percentDelta >= 0 ? 'var(--accent-text)' : 'var(--status-danger-text)',
                fontWeight: 500,
              }}
            >
              {item.percentDelta >= 0 ? (
                <TrendingUp size={14} strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <TrendingDown size={14} strokeWidth={1.5} aria-hidden="true" />
              )}
              {item.percentDelta >= 0 ? `+${item.percentDelta}%` : `${item.percentDelta}%`}
              {item.absoluteDelta ? ` (${item.absoluteDelta})` : ''} vs prev period
            </span>
          ) : isReady && item.absoluteDelta ? (
            <span className="type-footnote tabular">{item.absoluteDelta} vs prev period</span>
          ) : (
            <span
              className="type-footnote"
              style={isError ? { color: 'var(--status-danger-text)' } : undefined}
            >
              {item.errorMessage ?? item.unavailableReason ?? (isMasked ? 'Restricted to Finance & Executive' : 'No prior period comparison')}
            </span>
          )}
        </div>
      </div>

      <div className="kpi-footer">
        <span className="type-footnote">{item.freshness}</span>
        {resolvedPath && (
          <Link
            to={`${resolvedPath}${filterQueryString}`}
            className="tw-link"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)', fontSize: 'var(--type-footnote-size)', textDecoration: 'none' }}
          >
            <span>{linkText}</span>
            <ArrowRight size={13} strokeWidth={1.5} className="tw-card-arrow" aria-hidden="true" />
          </Link>
        )}
      </div>
    </article>
  );
}
