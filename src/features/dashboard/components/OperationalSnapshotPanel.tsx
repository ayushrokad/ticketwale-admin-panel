import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, UnavailableState } from '@/components/ui/StateViews';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { DashboardSnapshot } from '@/types/dashboard';
import { formatNumber } from '@/utils/formatters';
import type { AttentionItem } from '../types/dashboard.types';

export function OperationalSnapshotPanel({
  snapshot,
  attentionItems,
  filterQueryString,
  onRetry,
  onInspectCheckinsSpec,
}: {
  snapshot: DashboardSnapshot;
  attentionItems: AttentionItem[];
  filterQueryString: string;
  onRetry: () => void;
  onInspectCheckinsSpec: () => void;
}) {
  const attentionStatus = useMemo(() => {
    if (snapshot.alerts.status === 'error') return 'error' as const;
    if (snapshot.alerts.status === 'unavailable' && attentionItems.length === 0) {
      return 'unavailable' as const;
    }
    if (attentionItems.length === 0) return 'empty' as const;
    return 'ready' as const;
  }, [attentionItems.length, snapshot.alerts.status]);

  return (
    <div className="dash-side-stack">
      <article className="tw-card" aria-label="Needs Attention">
        <div className="kpi-card-top">
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <h2 className="type-headline">Needs Attention</h2>
            {attentionStatus === 'ready' && (
              <StatusBadge
                tone={attentionItems.some((i) => i.severity === 'critical') ? 'danger' : 'warning'}
                label={`${attentionItems.length} open`}
              />
            )}
          </div>
          <Link to="/alerts" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
            Alerts Center
          </Link>
        </div>

        {attentionStatus === 'error' ? (
          <ErrorState
            title="Alerts stream failed"
            message={snapshot.alerts.errorMessage ?? 'Unable to load action items.'}
            onRetry={onRetry}
          />
        ) : attentionStatus === 'unavailable' ? (
          <UnavailableState
            title="Alert stream unavailable"
            reason={snapshot.alerts.reason ?? 'No active alert stream connected.'}
          />
        ) : attentionStatus === 'empty' ? (
          <EmptyState
            title="All clear"
            description="No critical alerts, payment exceptions, or low-inventory events require action."
          />
        ) : (
          <>
            <div className="feed-list">
              {attentionItems.slice(0, 4).map((item) => (
                <div key={item.id} className="feed-item">
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <StatusBadge
                        tone={
                          item.severity === 'critical'
                            ? 'danger'
                            : item.severity === 'warning'
                              ? 'warning'
                              : 'info'
                        }
                        label={
                          item.severity === 'critical'
                            ? 'Critical'
                            : item.severity === 'warning'
                              ? 'Action'
                              : 'Info'
                        }
                      />
                      <span className="type-callout" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        {item.title}
                      </span>
                    </div>
                    <span className="type-footnote">{item.detail}</span>
                  </div>
                  <Link
                    to={item.to}
                    className="tw-link"
                    style={{ fontSize: 'var(--type-footnote-size)', whiteSpace: 'nowrap', flexShrink: 0 }}
                  >
                    {item.actionLabel}
                  </Link>
                </div>
              ))}
            </div>
            <div className="dash-section-footer">
              <span className="type-footnote">
                {attentionItems.length > 4
                  ? `Showing top 4 of ${attentionItems.length} items`
                  : 'System health & full triage'}
              </span>
              <Link
                to="/alerts"
                className="tw-link"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 'var(--space-1)',
                  fontSize: 'var(--type-footnote-size)',
                  textDecoration: 'none',
                }}
              >
                <span>View all</span>
                <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </article>

      <article className="tw-card" aria-label="Today's Check-ins">
        <div className="kpi-card-top">
          <h2 className="type-headline">Today&apos;s Check-ins</h2>
          <Link
            to={`/gate-operations${filterQueryString}`}
            className="tw-link"
            style={{ fontSize: 'var(--type-footnote-size)' }}
          >
            Gate Ops
          </Link>
        </div>

        {snapshot.gateOperations.status === 'error' ? (
          <ErrorState
            title="Gate check-ins unavailable"
            message={snapshot.gateOperations.errorMessage ?? 'Unable to fetch check-in snapshot.'}
            onRetry={onRetry}
          />
        ) : snapshot.gateOperations.status === 'unavailable' ? (
          <UnavailableState
            title="Gate telemetry unavailable"
            reason={snapshot.gateOperations.reason ?? 'Gate validation telemetry source not connected.'}
            onInspectSpec={onInspectCheckinsSpec}
          />
        ) : (
          <div className="dash-checkins-grid">
            <div className="mini-stat">
              <span className="type-footnote">Checked In</span>
              <strong className="type-title tabular">
                {formatNumber(snapshot.gateOperations.todayCheckIns)}
              </strong>
            </div>
            <div className="mini-stat">
              <span className="type-footnote">Check-in Rate</span>
              <strong className="type-title tabular">
                {snapshot.gateOperations.checkInRatePct !== null
                  ? `${snapshot.gateOperations.checkInRatePct}%`
                  : '—'}
              </strong>
            </div>
            <div className="mini-stat">
              <span className="type-footnote">Remaining</span>
              <strong className="type-title tabular">
                {formatNumber(snapshot.gateOperations.remainingEligible)}
              </strong>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
