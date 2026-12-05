import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Download, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { PlatformTrendChart, type TrendMetricKey } from '../charts/PlatformTrendChart';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { DEFAULT_FILTERS, FilterBar } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import {
  EmptyState,
  ErrorState,
  LoadingSkeleton,
  UnavailableState,
} from '../components/ui/StateViews';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SegmentedControl } from '../components/ui/controls/SegmentedControl';
import { useToast } from '../components/ui/Toast';
import {
  buildUnconfiguredSnapshot,
  fetchDashboardSnapshot,
} from '../data/dashboardAdapter';
import { METRIC_REGISTRY } from '../data/metricRegistry';
import type {
  DashboardFilterState,
  DashboardSnapshot,
  KpiValueItem,
} from '../types/dashboard';
import { exportRowsToCsv } from '../utils/exportCsv';
import {
  formatCurrency,
  formatDateShort,
  formatNumber,
  formatTimeShort,
} from '../utils/formatters';

const PRIMARY_KPI_ORDER = ['total_bookings', 'tickets_sold', 'active_events', 'gmv'] as const;
const SECONDARY_KPI_ORDER = [
  'total_organizations',
  'active_organizations',
  'total_customers',
  'active_customers',
] as const;

interface AttentionItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  detail: string;
  actionLabel: string;
  to: string;
}

function formatReadableTimestamp(raw: string): string {
  if (!raw) return '—';
  if (!raw.includes('T')) return raw;
  const datePart = formatDateShort(raw).replace(/\s+\d{4}$/, '');
  const timePart = formatTimeShort(raw);
  return timePart ? `${datePart} · ${timePart}` : datePart;
}

export function DashboardPage({
  apiBaseUrlOverride,
  fetchImpl,
}: {
  apiBaseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, can } = useAuth();
  const { pushToast } = useToast();
  const [filters, setFilters] = useState<DashboardFilterState>(DEFAULT_FILTERS);
  const [snapshot, setSnapshot] = useState<DashboardSnapshot>(() =>
    buildUnconfiguredSnapshot(DEFAULT_FILTERS, user.role)
  );
  const [loading, setLoading] = useState(false);
  const [activeMetricId, setActiveMetricId] = useState<string | null>(null);

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('dashboard', 'export');

  const [trendMetric, setTrendMetric] = useState<TrendMetricKey>(() =>
    canSeeMoney ? 'gmv' : 'bookings'
  );

  useEffect(() => {
    if (!canSeeMoney) {
      setTrendMetric((current) => (current === 'gmv' ? 'bookings' : current));
    }
  }, [canSeeMoney]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchDashboardSnapshot(filters, user.role, {
        baseUrl: apiBaseUrlOverride,
        fetchImpl,
      });
      setSnapshot(data);
    } finally {
      setLoading(false);
    }
  }, [filters, user.role, apiBaseUrlOverride, fetchImpl]);

  useEffect(() => {
    void load();
  }, [load]);

  const filterQueryString = useMemo(() => {
    const params = new URLSearchParams();
    params.set('range', filters.datePreset);
    if (filters.collectionModel !== 'all') params.set('model', filters.collectionModel);
    if (filters.organizationId && filters.organizationId !== 'all') params.set('org', filters.organizationId);
    if (filters.eventId && filters.eventId !== 'all') params.set('event', filters.eventId);
    if (filters.city && filters.city !== 'all') params.set('city', filters.city);
    return `?${params.toString()}`;
  }, [filters]);

  const primaryKpis = useMemo<KpiValueItem[]>(() => {
    const byId = new Map(snapshot.executiveKpis.map((k) => [k.id, k]));
    return PRIMARY_KPI_ORDER.map((id) => byId.get(id)).filter(
      (item): item is KpiValueItem => Boolean(item)
    );
  }, [snapshot.executiveKpis]);

  const secondaryKpis = useMemo<KpiValueItem[]>(() => {
    const byId = new Map(snapshot.executiveKpis.map((k) => [k.id, k]));
    return SECONDARY_KPI_ORDER.map((id) => byId.get(id)).filter(
      (item): item is KpiValueItem => Boolean(item)
    );
  }, [snapshot.executiveKpis]);

  const attentionItems = useMemo<AttentionItem[]>(() => {
    const list: AttentionItem[] = [];

    for (const al of snapshot.alerts.rows) {
      list.push({
        id: al.id,
        severity: al.severity,
        title: al.title,
        detail: `${al.relatedEntity} · ${formatReadableTimestamp(al.detectedAt)}`,
        actionLabel: 'Investigate',
        to: `/alerts/${al.id}`,
      });
    }

    if (snapshot.inventorySummary.status === 'ready') {
      const alreadyMentioned = new Set(list.map((i) => i.title.toLowerCase()));
      for (const ev of snapshot.inventorySummary.events) {
        if (ev.available < 0) {
          list.push({
            id: `neg-${ev.eventRef}`,
            severity: 'critical',
            title: `Negative inventory: ${ev.eventTitle}`,
            detail: `${ev.available} available · ${ev.organizerName}`,
            actionLabel: 'Inspect',
            to: `/events/${ev.eventRef}`,
          });
        } else if (
          ev.capacity > 0 &&
          ev.available > 0 &&
          ev.available / ev.capacity <= 0.15 &&
          !alreadyMentioned.has(ev.eventTitle.toLowerCase())
        ) {
          const pctLeft = Math.round((ev.available / ev.capacity) * 100);
          list.push({
            id: `low-${ev.eventRef}`,
            severity: 'warning',
            title: `Low inventory: ${ev.eventTitle}`,
            detail: `${formatNumber(ev.available)} left (${pctLeft}% remaining)`,
            actionLabel: 'Review',
            to: `/events/${ev.eventRef}`,
          });
        }
      }
    }

    const severityOrder = { critical: 0, warning: 1, info: 2 };
    return list.sort((a, b) => severityOrder[a.severity] - severityOrder[b.severity]);
  }, [snapshot.alerts.rows, snapshot.inventorySummary.events, snapshot.inventorySummary.status]);

  const topEvents = useMemo(() => {
    return [...snapshot.inventorySummary.events]
      .sort((a, b) => b.sold - a.sold)
      .slice(0, 5);
  }, [snapshot.inventorySummary.events]);

  const recentActivityRows = useMemo(
    () => snapshot.recentActivity.rows.slice(0, 5),
    [snapshot.recentActivity.rows]
  );

  function handleExportCsv() {
    if (!canExport) return;
    exportRowsToCsv(
      `ticketwale-dashboard-${filters.datePreset}.csv`,
      ['Metric', 'Value', 'Status', 'Freshness'],
      [...primaryKpis, ...secondaryKpis].map((k) => [
        k.label,
        k.valueDisplay ?? k.errorMessage ?? '—',
        k.status,
        k.freshness,
      ]),
      [
        ['Date Range', filters.datePreset],
        ['Collection Model', filters.collectionModel],
        ['Display Currency', filters.currency],
      ]
    );
    pushToast({
      tone: 'success',
      title: 'Dashboard snapshot exported',
      description: `Currency: ${filters.currency} · Range: ${filters.datePreset}`,
    });
  }

  const metricSpec = activeMetricId ? METRIC_REGISTRY[activeMetricId] : null;

  const seriesPoints = snapshot.financialSeriesState.points;

  const trendSummary = useMemo(() => {
    const valid = seriesPoints
      .map((pt) => ({ label: pt.label, val: pt[trendMetric] }))
      .filter((x): x is { label: string; val: number } => x.val !== null && x.val !== undefined && Number.isFinite(x.val));
    if (valid.length === 0) return null;
    const total = valid.reduce((sum, x) => sum + x.val, 0);
    const avg = Math.round(total / valid.length);
    const peak = valid.reduce((best, x) => (x.val > best.val ? x : best), valid[0]);
    const fmt = (v: number) =>
      trendMetric === 'gmv' ? formatCurrency(v, filters.currency, true) : formatNumber(v);
    return {
      totalDisplay: fmt(total),
      avgDisplay: fmt(avg),
      peakDisplay: `${fmt(peak.val)} (${peak.label})`,
    };
  }, [filters.currency, seriesPoints, trendMetric]);
  const hasActiveSeriesData = useMemo(() => {
    if (seriesPoints.length === 0) return false;
    return seriesPoints.some((pt) => {
      const val = pt[trendMetric];
      return val !== null && val !== undefined && Number.isFinite(val);
    });
  }, [seriesPoints, trendMetric]);

  const trendChartStatus = useMemo(() => {
    if (trendMetric === 'gmv' && !canSeeMoney) return 'unavailable' as const;
    if (snapshot.financialSeriesState.status === 'error') return 'error' as const;
    if (snapshot.financialSeriesState.status === 'unavailable') return 'unavailable' as const;
    if (!hasActiveSeriesData) return 'empty' as const;
    return 'ready' as const;
  }, [canSeeMoney, hasActiveSeriesData, snapshot.financialSeriesState.status, trendMetric]);

  const trendMetricMeta = {
    gmv: {
      summary: 'Confirmed Gross Merchandise Value across active collection models.',
      specId: 'gmv',
      emptyReason: 'No GMV trend data available for this period.',
    },
    bookings: {
      summary: 'Verified confirmed booking count across the selected timeframe.',
      specId: 'total_bookings',
      emptyReason: 'No daily booking trend points available for this period.',
    },
    ticketsSold: {
      summary: 'Paid tickets issued across confirmed bookings (excludes complimentary passes).',
      specId: 'tickets_sold',
      emptyReason: 'No daily ticket sales trend points available for this period.',
    },
  }[trendMetric];

  const attentionStatus = useMemo(() => {
    if (snapshot.alerts.status === 'error') return 'error' as const;
    if (snapshot.alerts.status === 'unavailable' && attentionItems.length === 0) {
      return 'unavailable' as const;
    }
    if (attentionItems.length === 0) return 'empty' as const;
    return 'ready' as const;
  }, [attentionItems.length, snapshot.alerts.status]);

  return (
    <div className="tab-content-stack">
      <Breadcrumbs items={[{ label: 'Overview', to: '/dashboard' }, { label: 'Main Dashboard' }]} />

      {/* Header */}
      <header className="page-header">
        <div>
          <h1 className="type-large-title">Main Dashboard</h1>
          <p className="type-callout" style={{ marginTop: 'var(--space-1)' }}>
            Executive platform overview and operational snapshot across Ticketwale.
          </p>
        </div>

        <div className="page-header-actions">
          <span className="type-footnote tabular">
            Last updated: {snapshot.lastUpdated}
          </span>

          {canExport ? (
            <>
              <Button variant="tertiary" onClick={() => void load()}>
                <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Refresh</span>
              </Button>
              <Button variant="primary" onClick={handleExportCsv}>
                <Download size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Export Snapshot</span>
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => void load()}>
              <RefreshCw size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Refresh</span>
            </Button>
          )}
        </div>
      </header>

      {/* Compact Global Filter Bar */}
      <FilterBar
        filters={filters}
        options={snapshot.filterOptions}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {loading ? (
        <div className="kpi-grid-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="tw-card">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Section 01: Four Primary Executive KPIs + Secondary Ecosystem Grouping */}
          <section aria-label="Primary Executive KPIs">
            <div className="kpi-grid-4">
              {primaryKpis.map((kpi) => (
                <KpiCard
                  key={kpi.id}
                  item={kpi}
                  filterQueryString={filterQueryString}
                  onOpenDefinition={(id) => setActiveMetricId(id)}
                />
              ))}
            </div>
          </section>

          <section className="kpi-secondary-section" aria-label="Platform Ecosystem KPIs">
            <div className="kpi-secondary-header">
              <h2 className="type-headline">Platform Ecosystem</h2>
              <span className="type-footnote">Organizer &amp; customer health across Ticketwale</span>
            </div>
            <div className="kpi-grid-4">
              {secondaryKpis.map((kpi) => (
                <KpiCard
                  key={kpi.id}
                  item={kpi}
                  compact
                  filterQueryString={filterQueryString}
                  onOpenDefinition={(id) => setActiveMetricId(id)}
                />
              ))}
            </div>
          </section>

          {/* Section 02 (Dominant Chart) + Sections 03 & 04 (Operational Snapshot) */}
          <section className="grid-split-8-4 dash-hero-split" aria-label="Platform Performance and Operational Snapshot">
            <ChartCard
              title="Performance Over Time"
              summary={trendMetricMeta.summary}
              status={trendChartStatus}
              unavailableReason={
                trendMetric === 'gmv' && !canSeeMoney
                  ? 'Financial charts are restricted to Executive and Finance roles.'
                  : snapshot.financialSeriesState.reason ?? 'Trend data source not connected.'
              }
              emptyReason={trendMetricMeta.emptyReason}
              errorMessage={snapshot.financialSeriesState.errorMessage}
              onRetry={() => void load()}
              onInspectSpec={() => setActiveMetricId(trendMetricMeta.specId)}
              headerControls={
                <SegmentedControl<TrendMetricKey>
                  value={trendMetric}
                  ariaLabel="Performance chart metric"
                  onChange={setTrendMetric}
                  options={[
                    { value: 'gmv', label: 'GMV' },
                    { value: 'bookings', label: 'Bookings' },
                    { value: 'ticketsSold', label: 'Tickets Sold' },
                  ]}
                />
              }
              chartView={
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <PlatformTrendChart
                    points={seriesPoints}
                    metric={trendMetric}
                    currency={filters.currency}
                  />
                  {trendSummary && (
                    <div className="tw-separator-top dash-checkins-grid">
                      <div className="mini-stat">
                        <span className="type-footnote">Series Total</span>
                        <strong className="type-title tabular">{trendSummary.totalDisplay}</strong>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Average / Period</span>
                        <strong className="type-title tabular">{trendSummary.avgDisplay}</strong>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Peak Period</span>
                        <strong className="type-title tabular">{trendSummary.peakDisplay}</strong>
                      </div>
                    </div>
                  )}
                </div>
              }
              tableView={
                <table className="tw-table">
                  <thead>
                    <tr>
                      <th>Period</th>
                      {canSeeMoney && <th className="num">GMV</th>}
                      <th className="num">Bookings</th>
                      <th className="num">Tickets Sold</th>
                    </tr>
                  </thead>
                  <tbody>
                    {seriesPoints.map((pt) => (
                      <tr key={pt.label}>
                        <td>{pt.label}</td>
                        {canSeeMoney && (
                          <td className="num">{formatCurrency(pt.gmv, filters.currency)}</td>
                        )}
                        <td className="num">
                          {pt.bookings !== null && pt.bookings !== undefined
                            ? formatNumber(pt.bookings)
                            : '—'}
                        </td>
                        <td className="num">
                          {pt.ticketsSold !== null && pt.ticketsSold !== undefined
                            ? formatNumber(pt.ticketsSold)
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />

            <div className="dash-side-stack">
              {/* Section 03: Needs Attention */}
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
                    onRetry={() => void load()}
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
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-1)', fontSize: 'var(--type-footnote-size)', textDecoration: 'none' }}
                      >
                        <span>View all</span>
                        <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                      </Link>
                    </div>
                  </>
                )}
              </article>

              {/* Section 04: Today's Check-ins (Compact Operational Snapshot) */}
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
                    onRetry={() => void load()}
                  />
                ) : snapshot.gateOperations.status === 'unavailable' ? (
                  <UnavailableState
                    title="Gate telemetry unavailable"
                    reason={snapshot.gateOperations.reason ?? 'Gate validation telemetry source not connected.'}
                    onInspectSpec={() => setActiveMetricId('todays_checkins')}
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
          </section>

          {/* Sections 05 & 06: Top Performing Events & Recent Activity */}
          <section className="grid-split-7-5" aria-label="Top Performing Events and Recent Activity">
            {/* Section 05: Top Performing Events */}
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
                  onRetry={() => void load()}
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

            {/* Section 06: Recent Activity */}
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
                  onRetry={() => void load()}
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
        </>
      )}

      {/* Metric Definition Governance Drawer */}
      <DetailDrawer
        open={Boolean(metricSpec)}
        title={metricSpec?.name ?? 'Metric Definition'}
        subtitle="Dashboard KPI Governance Specification"
        onClose={() => setActiveMetricId(null)}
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
    </div>
  );
}
