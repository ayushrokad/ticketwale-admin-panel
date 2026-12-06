import { ArrowRight, HelpCircle, TrendingDown, TrendingUp } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { METRIC_REGISTRY } from '../../data/metricRegistry';
import type { KpiValueItem } from '../../types/dashboard';
import { StatusBadge } from './StatusBadge';
import { Tooltip } from './Tooltip';

interface KpiCardProps {
  item: KpiValueItem;
  onOpenDefinition?: (metricSpecId: string) => void;
  filterQueryString?: string;
  actionLabel?: string;
  compact?: boolean;
  tooltip?: string;
}

const DRILLDOWN_LABELS: Record<string, string> = {
  '/orders': 'Open Bookings',
  '/bookings': 'Open Bookings',
  '/finance': 'Open Finance',
  '/financial-management': 'Open Finance',
  '/tickets': 'Open Tickets',
  '/organizations': 'Open Organizers',
  '/events': 'Open Events',
  '/customers': 'Open Customers',
  '/gates': 'Open Gates',
  '/gate-operations': 'Open Gates',
};

export function KpiCard({
  item,
  onOpenDefinition,
  filterQueryString = '',
  actionLabel,
  compact = false,
  tooltip,
}: KpiCardProps) {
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
  const spec = METRIC_REGISTRY[item.metricSpecId];
  const tooltipText = tooltip ?? spec?.formula ?? item.label;

  return (
    <article
      className={[
        'tw-card',
        compact ? 'tw-card-compact' : '',
        isInteractive ? 'tw-card-interactive' : '',
      ]
        .filter(Boolean)
        .join(' ')}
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
          <Tooltip content={tooltipText}>
            <button
              type="button"
              className="kpi-label-btn"
              onClick={() => onOpenDefinition(item.metricSpecId)}
              aria-label={`Inspect definition for ${item.label}`}
            >
              <span>{item.label}</span>
              <HelpCircle size={14} strokeWidth={1.5} aria-hidden="true" />
            </button>
          </Tooltip>
        ) : (
          <Tooltip content={tooltipText}>
            <span className="type-callout" style={{ fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span>{item.label}</span>
              <HelpCircle size={13} strokeWidth={1.5} aria-hidden="true" style={{ color: 'var(--text-tertiary)' }} />
            </span>
          </Tooltip>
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
              {item.errorMessage ??
                item.unavailableReason ??
                (isMasked
                  ? 'Restricted to Finance & Executive'
                  : item.comparisonLabel ?? 'No prior period comparison')}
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
