import { Link } from 'react-router-dom';
import { EmptyState, ErrorState, UnavailableState } from '@/components/ui/StateViews';
import { StatusBadge } from '@/components/ui/StatusBadge';
import type { DashboardSnapshot } from '@/types/dashboard';
import { formatNumber } from '@/utils/formatters';
import { formatReadableTimestamp } from '../types/dashboard.types';

export function DashboardBottomPanels({
  snapshot,
  topEvents,
  recentActivityRows,
  filterQueryString,
  onRetry,
}: {
  snapshot: DashboardSnapshot;
  topEvents: DashboardSnapshot['inventorySummary']['events'];
  recentActivityRows: DashboardSnapshot['recentActivity']['rows'];
  filterQueryString: string;
  onRetry: () => void;
}) {
  return (
    <section className="grid-split-7-5" aria-label="Top Performing Events and Recent Activity">
      <article className="tw-card" aria-label="Top Performing Events">
        <div className="kpi-card-top">
          <div>
            <h2 className="type-headline">Top Performing Events</h2>
            <p className="type-footnote" style={{ marginTop: 2 }}>
              Ranked by paid ticket volume and capacity sell-through
            </p>
          </div>
          <Link
            to={`/events${filterQueryString}`}
            className="tw-link"
            style={{ fontSize: 'var(--type-footnote-size)', whiteSpace: 'nowrap' }}
          >
            View all events
          </Link>
        </div>

        {snapshot.inventorySummary.status === 'error' ? (
          <ErrorState
            title="Events summary failed"
            message={snapshot.inventorySummary.errorMessage ?? 'Unable to load top events.'}
            onRetry={onRetry}
          />
        ) : snapshot.inventorySummary.status === 'unavailable' ? (
          <UnavailableState
            title="Events source unavailable"
            reason={snapshot.inventorySummary.reason ?? 'Event inventory telemetry not connected.'}
          />
        ) : topEvents.length === 0 ? (
          <EmptyState
            title="No active events found"
            description="No events match the active filter criteria."
          />
        ) : (
          <div className="dash-event-list">
            {topEvents.map((ev) => {
              const sellThrough =
                ev.capacity > 0 ? Math.round((ev.sold / ev.capacity) * 1000) / 10 : 0;
              const barPct = Math.min(100, Math.max(0, sellThrough));
              const isAnomaly = ev.available < 0;
              return (
                <div key={ev.eventRef} className="dash-event-row">
                  <div className="dash-event-row-top">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        <Link to={`/events/${ev.eventRef}`} className="dash-event-title-link">
                          {ev.eventTitle}
                        </Link>
                        {isAnomaly && <StatusBadge tone="danger" label={`${ev.available} Anomaly`} />}
                      </div>
                      <div className="type-footnote">
                        {ev.organizerName} · {ev.city}
                      </div>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div className="type-callout tabular" style={{ color: 'var(--text-primary)', fontWeight: 600 }}>
                        {formatNumber(ev.sold)} tickets
                      </div>
                      <div className="type-footnote tabular">
                        {sellThrough}% of {formatNumber(ev.capacity)}
                      </div>
                    </div>
                  </div>
                  <div className="bar-track" aria-hidden="true">
                    <div
                      className={`bar-fill ${isAnomaly ? 'danger' : 'info'}`}
                      style={{ width: `${barPct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </article>

      <article className="tw-card" aria-label="Recent Activity">
        <div className="kpi-card-top">
          <div>
            <h2 className="type-headline">Recent Activity</h2>
            <p className="type-footnote" style={{ marginTop: 2 }}>
              Latest verified platform milestones
            </p>
          </div>
          <Link
            to="/live-activity"
            className="tw-link"
            style={{ fontSize: 'var(--type-footnote-size)', whiteSpace: 'nowrap' }}
          >
            View all
          </Link>
        </div>

        {snapshot.recentActivity.status === 'error' ? (
          <ErrorState
            title="Activity feed failed"
            message={snapshot.recentActivity.errorMessage ?? 'Unable to load recent activity.'}
            onRetry={onRetry}
          />
        ) : snapshot.recentActivity.status === 'unavailable' ? (
          <UnavailableState
            title="Activity source unavailable"
            reason={snapshot.recentActivity.reason ?? 'Activity stream source not connected.'}
          />
        ) : recentActivityRows.length === 0 ? (
          <EmptyState
            title="No activity recorded"
            description="No platform activity events exist for this window."
          />
        ) : (
          <div className="feed-list">
            {recentActivityRows.map((act) => (
              <div key={act.id} className="feed-item">
                <div style={{ minWidth: 0 }}>
                  <div className="type-callout" style={{ color: 'var(--text-primary)' }}>
                    {act.summary}
                  </div>
                  <div className="type-footnote" style={{ marginTop: 2 }}>
                    <span className="mono">{act.entityRef}</span> · {act.actor}
                  </div>
                </div>
                <span
                  className="type-footnote tabular"
                  style={{ whiteSpace: 'nowrap', flexShrink: 0 }}
                  title={act.timestamp}
                >
                  {formatReadableTimestamp(act.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </article>
    </section>
  );
}
