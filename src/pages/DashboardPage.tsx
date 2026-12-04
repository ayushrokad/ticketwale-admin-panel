import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Download,
  RefreshCw,
  ServerOff,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { canViewFinancialAmounts, MASTER_NAVIGATION } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { BookingStatusBarChart } from '../charts/BookingStatusBarChart';
import { MultiLineFinancialChart } from '../charts/MultiLineFinancialChart';
import { RankedComparisonBars } from '../charts/RankedComparisonBars';
import { Breadcrumbs } from '../components/layout/Breadcrumbs';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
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
import { resolveStatusTone } from '../utils/statusTone';
import {
  buildUnconfiguredSnapshot,
  fetchDashboardSnapshot,
} from '../data/dashboardAdapter';
import { METRIC_REGISTRY } from '../data/metricRegistry';
import type {
  DashboardFilterState,
  DashboardSnapshot,
  InventoryEventSummary,
  MaskedBookingRow,
  MaskedPayoutRow,
  MaskedRefundRow,
  MaskedTransactionRow,
  OrganizationSummary,
} from '../types/dashboard';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';

type SummaryTab = 'bookings' | 'transactions' | 'refunds' | 'payouts';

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
  const [summaryTab, setSummaryTab] = useState<SummaryTab>('bookings');
  const [selectedRecord, setSelectedRecord] = useState<{
    title: string;
    subtitle: string;
    fields: Array<[string, string]>;
  } | null>(null);

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('dashboard', 'export');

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
    if (filters.organizationId) params.set('org', filters.organizationId);
    if (filters.eventId) params.set('event', filters.eventId);
    if (filters.city) params.set('city', filters.city);
    return `?${params.toString()}`;
  }, [filters]);

  function handleExportCsv() {
    if (!canExport) return;
    exportRowsToCsv(
      `ticketwale-dashboard-${filters.datePreset}.csv`,
      ['Metric', 'Value', 'Status', 'Freshness'],
      snapshot.executiveKpis.map((k) => [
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
    pushToast({ tone: 'success', title: 'Dashboard snapshot exported', description: `Currency: ${filters.currency} · Range: ${filters.datePreset}` });
  }

  const metricSpec = activeMetricId ? METRIC_REGISTRY[activeMetricId] : null;

  const orgColumns: TableColumn<OrganizationSummary>[] = [
    {
      key: 'name',
      header: 'Organization',
      sortValue: (r) => r.name,
      render: (r) => <div className="tw-cell-entity"><strong>{r.name}</strong></div>,
    },
    {
      key: 'model',
      header: 'Default Model',
      render: (r) => (
        <StatusBadge
          tone={r.defaultModel === 'platform' ? 'info' : 'neutral'}
          label={r.defaultModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
        />
      ),
    },
    { key: 'events', header: 'Events', align: 'right', sortValue: (r) => r.eventsCount, render: (r) => formatNumber(r.eventsCount) },
    { key: 'bookings', header: 'Bookings', align: 'right', sortValue: (r) => r.bookingsCount, render: (r) => formatNumber(r.bookingsCount) },
    { key: 'tickets', header: 'Tickets Sold', align: 'right', sortValue: (r) => r.ticketsSold, render: (r) => formatNumber(r.ticketsSold) },
    {
      key: 'gmv',
      header: 'GMV',
      align: 'right',
      sortValue: (r) => r.gmv,
      render: (r) => (canSeeMoney ? formatCurrency(r.gmv, filters.currency, true) : '••••'),
    },
    {
      key: 'rev',
      header: 'Platform Rev',
      align: 'right',
      render: (r) =>
        canSeeMoney ? (
          r.platformRevenueContribution !== null ? (
            formatCurrency(r.platformRevenueContribution, filters.currency, true)
          ) : (
            <span className="type-footnote">—</span>
          )
        ) : (
          '••••'
        ),
    },
  ];

  const eventColumns: TableColumn<InventoryEventSummary>[] = [
    {
      key: 'title',
      header: 'Event',
      sortValue: (r) => r.eventTitle,
      render: (r) => (
        <div className="tw-cell-entity">
          <div style={{ fontWeight: 500 }}>{r.eventTitle}</div>
          <div className="type-footnote">{r.organizerName} · {r.city}</div>
        </div>
      ),
    },
    {
      key: 'model',
      header: 'Collection Model',
      render: (r) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <StatusBadge
            tone={r.collectionModel === 'platform' ? 'info' : 'neutral'}
            label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
          />
          <span className="type-footnote">
            {r.configSource === 'event_override' ? 'Event override' : 'Inherited'}
          </span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <StatusBadge
          tone={r.status === 'Ongoing' ? 'success' : r.status === 'Cancelled' ? 'danger' : r.status === 'Draft' ? 'neutral' : 'info'}
          label={r.status}
        />
      ),
    },
    { key: 'sold', header: 'Sold / Cap', align: 'right', sortValue: (r) => r.sold, render: (r) => `${formatNumber(r.sold)} / ${formatNumber(r.capacity)}` },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortValue: (r) => r.available,
      render: (r) =>
        r.available < 0 ? (
          <StatusBadge tone="danger" label={`${r.available} Anomaly`} />
        ) : (
          formatNumber(r.available)
        ),
    },
    {
      key: 'gmv',
      header: 'Booking Value',
      align: 'right',
      sortValue: (r) => r.gmv,
      render: (r) => (canSeeMoney ? formatCurrency(r.gmv, filters.currency, true) : '••••'),
    },
  ];

  const bookingColumns: TableColumn<MaskedBookingRow>[] = [
    { key: 'ref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    { key: 'evt', header: 'Event', render: (r) => r.eventTitle },
    { key: 'qty', header: 'Qty', align: 'right', render: (r) => formatNumber(r.ticketQty) },
    { key: 'val', header: 'Value', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.bookingValue, r.currency) : '••••') },
    {
      key: 'status',
      header: 'Payment Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.paymentStatus)} label={r.paymentStatus} />,
    },
    { key: 'time', header: 'Time', align: 'right', render: (r) => r.timestamp },
  ];

  const txnColumns: TableColumn<MaskedTransactionRow>[] = [
    { key: 'ref', header: 'TXN Ref', render: (r) => <span className="mono">{r.txnRef}</span> },
    { key: 'bref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    {
      key: 'model',
      header: 'Model',
      render: (r) => (
        <StatusBadge tone={r.collectionModel === 'platform' ? 'info' : 'neutral'} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} />
      ),
    },
    { key: 'prov', header: 'Provider', render: (r) => r.provider },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} />,
    },
    { key: 'tm', header: 'Time', align: 'right', render: (r) => r.timestamp },
  ];

  const refundColumns: TableColumn<MaskedRefundRow>[] = [
    { key: 'ref', header: 'Refund Ref', render: (r) => <span className="mono">{r.refundRef}</span> },
    { key: 'bref', header: 'Booking', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} />,
    },
    { key: 'tm', header: 'Time', align: 'right', render: (r) => r.timestamp },
  ];

  const payoutColumns: TableColumn<MaskedPayoutRow>[] = [
    { key: 'ref', header: 'Payout Ref', render: (r) => <span className="mono">{r.payoutRef}</span> },
    { key: 'org', header: 'Organizer', render: (r) => r.organizerName },
    { key: 'amt', header: 'Amount', align: 'right', render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
    {
      key: 'st',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.status)} label={r.status} />,
    },
    { key: 'dt', header: 'Settlement Date', align: 'right', render: (r) => r.settlementDate },
  ];

  const quickActions = MASTER_NAVIGATION.filter((n) => n.id !== 'dashboard' && can(n.resource)).slice(0, 12);

  const financialChartStatus = !canSeeMoney
    ? 'unavailable'
    : snapshot.financialSeriesState.status;

  return (
    <div className="tab-content-stack">
      <Breadcrumbs items={[{ label: 'Overview', to: '/dashboard' }, { label: 'Main Dashboard' }]} />

      {/* Section 01: Header */}
      <header className="page-header">
        <div>
          <h1 className="type-large-title">Main Dashboard</h1>
          <p className="type-callout" style={{ marginTop: 'var(--space-1)' }}>
            Platform-wide business, hybrid financial, inventory, check-in, and operational overview across Ticketwale.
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

      {/* Global Cascading Filter Bar */}
      <FilterBar
        filters={filters}
        options={snapshot.filterOptions}
        onChange={setFilters}
        onReset={() => setFilters(DEFAULT_FILTERS)}
      />

      {loading ? (
        <div className="kpi-grid-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="tw-card">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : (
        <>
          {/* Row 1 & Row 2: 8 Executive KPIs */}
          <section aria-label="Executive KPIs">
            <div className="kpi-grid-4">
              {snapshot.executiveKpis.map((kpi) => (
                <KpiCard
                  key={kpi.id}
                  item={kpi}
                  filterQueryString={filterQueryString}
                  onOpenDefinition={(id) => setActiveMetricId(id)}
                />
              ))}
            </div>
          </section>

          {/* Row 3: Financial Performance & Hybrid Architecture */}
          <section aria-label="Financial performance" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div className="grid-split-8-4">
              <ChartCard
                title="GMV & Hybrid Collection Trend"
                summary="Separates consolidated GMV, Platform-Collected Cash (Model A), and Organizer-Collected Value (Model B) without double counting."
                status={financialChartStatus}
                unavailableReason={
                  !canSeeMoney
                    ? 'Financial charts are restricted to Executive and Finance roles.'
                    : snapshot.financialSeriesState.reason ?? 'Financial data source not connected.'
                }
                emptyReason={snapshot.financialSeriesState.reason}
                errorMessage={snapshot.financialSeriesState.errorMessage}
                onRetry={() => void load()}
                onInspectSpec={() => setActiveMetricId('gmv')}
                chartView={<MultiLineFinancialChart points={snapshot.financialSeriesState.points} currency={filters.currency} />}
                tableView={
                  <table className="tw-table">
                    <thead>
                      <tr>
                        <th>Period</th>
                        <th className="num">Total GMV</th>
                        <th className="num">Platform Cash (A)</th>
                        <th className="num">Organizer Value (B)</th>
                        <th className="num">Platform Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {snapshot.financialSeriesState.points.map((pt) => (
                        <tr key={pt.label}>
                          <td>{pt.label}</td>
                          <td className="num">{formatCurrency(pt.gmv, filters.currency)}</td>
                          <td className="num">{formatCurrency(pt.platformCollectedCash, filters.currency)}</td>
                          <td className="num">{formatCurrency(pt.organizerCollectedValue, filters.currency)}</td>
                          <td className="num">
                            {pt.platformRevenue !== null ? formatCurrency(pt.platformRevenue, filters.currency) : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                }
              />

              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                {/* Hybrid Collection Model Comparison */}
                <article className="tw-card">
                  <div className="kpi-card-top">
                    <h3 className="type-headline">Collection Model Comparison</h3>
                    <Link to="/financial-management/collection-models" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                      Configure
                    </Link>
                  </div>
                  {!canSeeMoney ? (
                    <UnavailableState
                      title="Restricted"
                      reason="Restricted to Executive & Finance roles."
                      onInspectSpec={() => setActiveMetricId('platform_collected_cash')}
                    />
                  ) : snapshot.hybridComparison.status === 'error' ? (
                    <ErrorState
                      title="Collection comparison failed"
                      message={snapshot.hybridComparison.errorMessage ?? 'Unable to load collection split.'}
                      onRetry={() => void load()}
                    />
                  ) : snapshot.hybridComparison.status === 'unavailable' ? (
                    <UnavailableState
                      title="Collection source unavailable"
                      reason={snapshot.hybridComparison.reason ?? 'Financial ledger source not connected.'}
                      onInspectSpec={() => setActiveMetricId('platform_collected_cash')}
                    />
                  ) : snapshot.hybridComparison.status === 'empty' ? (
                    <EmptyState
                      title="No collection records"
                      description="No platform or organizer collections exist for this selection."
                    />
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                      <div className="mini-stat">
                        <span className="type-footnote">Platform Collection (Model A · {snapshot.hybridComparison.platformCollectionCount} events)</span>
                        <span className="type-title tabular">{formatCurrency(snapshot.hybridComparison.platformCollectedCash, filters.currency)}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Organizer Collection (Model B · {snapshot.hybridComparison.organizerCollectionCount} events)</span>
                        <span className="type-title tabular">{formatCurrency(snapshot.hybridComparison.organizerCollectedValue, filters.currency)}</span>
                      </div>
                      <span className="type-footnote">
                        Event-level model overrides active: <strong>{snapshot.hybridComparison.eventOverrideCount}</strong>
                      </span>
                    </div>
                  )}
                </article>

                {/* Platform Financial Position */}
                <article className="tw-card">
                  <div className="kpi-card-top">
                    <h3 className="type-headline">Platform Financial Position</h3>
                    <Link to="/financial-management/balances" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                      Balances
                    </Link>
                  </div>
                  {snapshot.financialPosition.status === 'error' ? (
                    <ErrorState
                      title="Financial position unavailable"
                      message={snapshot.financialPosition.errorMessage ?? 'Failed to fetch ledger metrics.'}
                      onRetry={() => void load()}
                    />
                  ) : (
                    <div className="position-grid-2">
                      <div className="mini-stat">
                        <span className="type-footnote">Platform Revenue</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.recognizedPlatformRevenue ?? '—'}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Comm. Assessed</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.commissionAssessed ?? '—'}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Comm. Collected</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.commissionCollected ?? '—'}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Comm. Receivable</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.commissionReceivable ?? '—'}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Org Net Payable</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.organizerNetPayable ?? '—'}</span>
                      </div>
                      <div className="mini-stat">
                        <span className="type-footnote">Outstanding Settlement</span>
                        <span className="type-callout tabular">{snapshot.financialPosition.outstandingSettlement ?? '—'}</span>
                      </div>
                    </div>
                  )}
                </article>
              </div>
            </div>

            {/* Extended Financial Summary Strip */}
            <div className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Financial &amp; Settlement Breakdown</h3>
                <Link to="/financial-management" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  Open Financial Management
                </Link>
              </div>
              <div className="metric-strip-grid">
                <div className="mini-stat"><span className="type-footnote">Average Order Value</span><strong className="tabular">{snapshot.financialPosition.averageOrderValue ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Payment Success Rate</span><strong className="tabular">{snapshot.financialPosition.paymentSuccessRate ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Completed Refunds</span><strong className="tabular">{snapshot.financialPosition.completedRefunds ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Pending Refunds</span><strong className="tabular">{snapshot.financialPosition.pendingRefunds ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Completed Payouts</span><strong className="tabular">{snapshot.financialPosition.completedPayouts ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Pending Payouts</span><strong className="tabular">{snapshot.financialPosition.pendingPayouts ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Discounts Applied</span><strong className="tabular">{snapshot.financialPosition.discounts ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Gateway Charges</span><strong className="tabular">{snapshot.financialPosition.gatewayCharges ?? '—'}</strong></div>
                <div className="mini-stat"><span className="type-footnote">Taxes Collected</span><strong className="tabular">{snapshot.financialPosition.taxesCollected ?? '—'}</strong></div>
              </div>
            </div>
          </section>

          {/* Row 4: Booking Performance & Ticket Inventory */}
          <section className="grid-split-2" aria-label="Bookings and ticket inventory">
            <ChartCard
              title="Booking Performance & Status Distribution"
              summary={
                snapshot.bookingStats.status === 'ready'
                  ? `${formatNumber(snapshot.bookingStats.confirmed)} confirmed of ${formatNumber(snapshot.bookingStats.attempts)} attempts${snapshot.bookingStats.ticketsPerBooking ? ` · Avg ${snapshot.bookingStats.ticketsPerBooking} tickets/booking.` : '.'}`
                  : 'Confirmed, pending, failed, cancelled, and refunded booking breakdown.'
              }
              status={snapshot.bookingStats.status}
              unavailableReason={snapshot.bookingStats.reason ?? 'Booking performance source not connected.'}
              emptyReason={snapshot.bookingStats.reason ?? 'No bookings recorded for this period.'}
              errorMessage={snapshot.bookingStats.errorMessage}
              onRetry={() => void load()}
              onInspectSpec={() => setActiveMetricId('total_bookings')}
              chartView={
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <BookingStatusBarChart slices={snapshot.bookingStats.distribution} currency={filters.currency} />
                  <div className="tw-separator-top metric-strip-grid">
                    <div className="mini-stat"><span className="type-footnote">Partial Refunds</span><strong className="tabular">{formatNumber(snapshot.bookingStats.partialRefunds)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Conversion Rate</span><strong>{snapshot.bookingStats.conversionRate ?? '—'}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Abandonment Rate</span><strong>{snapshot.bookingStats.abandonmentRate ?? '—'}</strong></div>
                  </div>
                </div>
              }
              tableView={
                <table className="tw-table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th className="num">Bookings</th>
                      <th className="num">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.bookingStats.distribution.map((s) => (
                      <tr key={s.status}>
                        <td>{s.status}</td>
                        <td className="num">{formatNumber(s.count)}</td>
                        <td className="num">{canSeeMoney ? formatCurrency(s.value, filters.currency) : '••••'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />

            <ChartCard
              title="Ticket & Inventory Utilization"
              summary={
                snapshot.inventorySummary.status === 'ready'
                  ? `${formatNumber(snapshot.inventorySummary.sold)} sold · ${formatNumber(snapshot.inventorySummary.available)} available · ${snapshot.inventorySummary.utilizationPct}% utilized.`
                  : 'Sold versus available tickets, holds, complimentary allocations, and utilization.'
              }
              badge={
                snapshot.inventorySummary.negativeInventoryCount > 0 ? (
                  <StatusBadge tone="danger" label={`${snapshot.inventorySummary.negativeInventoryCount} Negative Inventory Anomaly`} />
                ) : undefined
              }
              status={snapshot.inventorySummary.status}
              unavailableReason={snapshot.inventorySummary.reason ?? 'Inventory telemetry source not connected.'}
              emptyReason={snapshot.inventorySummary.reason ?? 'No event inventory available for this period.'}
              errorMessage={snapshot.inventorySummary.errorMessage}
              onRetry={() => void load()}
              onInspectSpec={() => setActiveMetricId('inventory_utilization')}
              chartView={
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <RankedComparisonBars
                    items={snapshot.inventorySummary.events.slice(0, 5).map((e) => ({
                      label: e.eventTitle,
                      secondaryLabel: `Cap ${formatNumber(e.capacity)} · Free ${formatNumber(e.free)}`,
                      value: e.available < 0 ? e.available : e.sold,
                      max: e.capacity,
                      displayValue:
                        e.available < 0
                          ? `${formatNumber(e.sold)} sold (${e.available} avail)`
                          : `${formatNumber(e.sold)} sold · ${formatNumber(e.available)} avail`,
                      alert: e.available < 0,
                    }))}
                  />
                  <div className="tw-separator-top metric-strip-grid">
                    <div className="mini-stat"><span className="type-footnote">Total Capacity</span><strong className="tabular">{formatNumber(snapshot.inventorySummary.totalCapacity)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Reserved / Held</span><strong className="tabular">{formatNumber(snapshot.inventorySummary.reserved)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Complimentary (Free)</span><strong className="tabular">{formatNumber(snapshot.inventorySummary.free)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Sold-out / Low Inv</span><strong className="tabular">{snapshot.inventorySummary.soldOutEventsCount} / {snapshot.inventorySummary.lowInventoryEventsCount}</strong></div>
                  </div>
                </div>
              }
              tableView={
                <table className="tw-table">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th className="num">Capacity</th>
                      <th className="num">Sold</th>
                      <th className="num">Reserved</th>
                      <th className="num">Available</th>
                      <th className="num">Free</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.inventorySummary.events.map((e) => (
                      <tr key={e.eventRef}>
                        <td>{e.eventTitle}</td>
                        <td className="num">{formatNumber(e.capacity)}</td>
                        <td className="num">{formatNumber(e.sold)}</td>
                        <td className="num">{formatNumber(e.reserved)}</td>
                        <td className="num">{e.available}</td>
                        <td className="num">{formatNumber(e.free)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              }
            />
          </section>

          {/* Row 5: Top Organizations & Top Events (Full-width tables for zero cramped wrapping) */}
          <section className="grid-split-12" aria-label="Organization and event rankings">
            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Top Organizations</h3>
                <Link to={`/organizations${filterQueryString}`} className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  View all organizations
                </Link>
              </div>
              <DataTable
                columns={orgColumns}
                rows={snapshot.topOrganizations.rows}
                rowKey={(r) => r.orgRef}
                status={snapshot.topOrganizations.status}
                unavailableReason={snapshot.topOrganizations.reason ?? 'No organizations found.'}
                emptyTitle="No organizations found"
                emptyDescription="No organizations match the active filter criteria."
                errorMessage={snapshot.topOrganizations.errorMessage}
                onRetry={() => void load()}
              />
            </article>

            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Top Events</h3>
                <Link to={`/events${filterQueryString}`} className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  View all events
                </Link>
              </div>
              <DataTable
                columns={eventColumns}
                rows={snapshot.inventorySummary.events}
                rowKey={(r) => r.eventRef}
                status={snapshot.inventorySummary.status}
                unavailableReason={snapshot.inventorySummary.reason ?? 'No events found.'}
                emptyTitle="No events found"
                emptyDescription="No events match the active filter criteria."
                errorMessage={snapshot.inventorySummary.errorMessage}
                onRetry={() => void load()}
              />
            </article>
          </section>

          {/* Row 6 & Row 7: Customer Insights & Gate Operations */}
          <section className="grid-split-2" aria-label="Customer insights and gate operations">
            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Customer &amp; Geographic Insights</h3>
                <Link to={`/customers${filterQueryString}`} className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  Open Customers
                </Link>
              </div>
              {snapshot.customerInsights.status === 'error' ? (
                <ErrorState
                  title="Customer insights failed"
                  message={snapshot.customerInsights.errorMessage ?? 'Unable to load customer metrics.'}
                  onRetry={() => void load()}
                />
              ) : snapshot.customerInsights.status === 'unavailable' ? (
                <UnavailableState
                  title="Customer source unavailable"
                  reason={snapshot.customerInsights.reason ?? 'Customer directory source not connected.'}
                />
              ) : snapshot.customerInsights.status === 'empty' ? (
                <EmptyState
                  title="No customer activity recorded"
                  description={snapshot.customerInsights.reason ?? 'No customer records match the selected filters.'}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <div className="metric-strip-grid">
                    <div className="mini-stat"><span className="type-footnote">New Customers</span><strong className="tabular">{formatNumber(snapshot.customerInsights.newCustomers)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">First-time vs Returning</span><strong className="tabular">{formatNumber(snapshot.customerInsights.firstTimeBuyers)} / {formatNumber(snapshot.customerInsights.returningBuyers)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Repeat Buyer Rate</span><strong className="tabular">{snapshot.customerInsights.repeatRatePct !== null ? `${snapshot.customerInsights.repeatRatePct}%` : '—'}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Customer LTV</span><strong>—</strong></div>
                  </div>
                  {snapshot.customerInsights.topCities.length > 0 ? (
                    <RankedComparisonBars
                      items={snapshot.customerInsights.topCities.map((c) => ({
                        label: c.city,
                        value: c.bookings,
                        max: Math.max(...snapshot.customerInsights.topCities.map((x) => x.bookings), 1),
                        displayValue: `${formatNumber(c.bookings)} bookings`,
                      }))}
                    />
                  ) : (
                    <EmptyState title="No geographic breakdown" description="No city-level bookings recorded for this period." />
                  )}
                </div>
              )}
            </article>

            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Gate &amp; Entry Operations</h3>
                <Link to={`/gate-operations${filterQueryString}`} className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  Open Gate Operations
                </Link>
              </div>
              {snapshot.gateOperations.status === 'error' ? (
                <ErrorState
                  title="Gate operations failed"
                  message={snapshot.gateOperations.errorMessage ?? 'Unable to fetch scan telemetry.'}
                  onRetry={() => void load()}
                />
              ) : snapshot.gateOperations.status === 'unavailable' ? (
                <UnavailableState
                  title="Gate telemetry unavailable"
                  reason={snapshot.gateOperations.reason ?? 'Gate validation telemetry source not connected.'}
                  onInspectSpec={() => setActiveMetricId('todays_checkins')}
                />
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <div className="metric-strip-grid">
                    <div className="mini-stat"><span className="type-footnote">Today&apos;s Check-ins</span><strong className="tabular">{formatNumber(snapshot.gateOperations.todayCheckIns)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Check-in Rate</span><strong className="tabular">{snapshot.gateOperations.checkInRatePct !== null ? `${snapshot.gateOperations.checkInRatePct}%` : '—'}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Remaining Eligible</span><strong className="tabular">{formatNumber(snapshot.gateOperations.remainingEligible)}</strong></div>
                  </div>
                  <div className="tw-separator-top" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
                    <StatusBadge tone="success" label={`Valid: ${snapshot.gateOperations.scanOutcomes.valid}`} />
                    <StatusBadge tone="warning" label={`Duplicate (Used): ${snapshot.gateOperations.scanOutcomes.usedDuplicate}`} />
                    <StatusBadge tone="danger" label={`Invalid: ${snapshot.gateOperations.scanOutcomes.invalid}`} />
                    <StatusBadge tone="danger" label={`Wrong Event: ${snapshot.gateOperations.scanOutcomes.wrongEvent}`} />
                    <StatusBadge tone="neutral" label={`Expired: ${snapshot.gateOperations.scanOutcomes.expired}`} />
                  </div>
                </div>
              )}
            </article>
          </section>

          {/* Row 8: Tabbed Summary Tables & Recent Platform Activity */}
          <section className="grid-split-8-4" aria-label="Recent records and live activity">
            <article className="tw-card">
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
                <h3 className="type-headline">Operational Records (Masked PII)</h3>
                <SegmentedControl<'bookings' | 'transactions' | 'refunds' | 'payouts'>
                  value={summaryTab}
                  ariaLabel="Summary table tabs"
                  onChange={setSummaryTab}
                  options={[
                    { value: 'bookings', label: 'Bookings' },
                    { value: 'transactions', label: 'Transactions' },
                    { value: 'refunds', label: 'Refunds' },
                    { value: 'payouts', label: 'Payouts' },
                  ]}
                />
              </div>

              {summaryTab === 'bookings' && (
                <DataTable
                  columns={bookingColumns}
                  rows={snapshot.tables.recentBookings.rows}
                  rowKey={(r) => r.bookingRef}
                  status={snapshot.tables.recentBookings.status}
                  unavailableReason={snapshot.tables.recentBookings.reason}
                  emptyTitle="No bookings found"
                  emptyDescription="No bookings match the active dashboard filters."
                  errorMessage={snapshot.tables.recentBookings.errorMessage}
                  onRetry={() => void load()}
                  onRowClick={(r) =>
                    setSelectedRecord({
                      title: r.bookingRef,
                      subtitle: r.eventTitle,
                      fields: [
                        ['Customer (Masked)', r.customerMasked],
                        ['Tickets', String(r.ticketQty)],
                        ['Value', canSeeMoney ? formatCurrency(r.bookingValue, r.currency) : '••••'],
                        ['Collection Model', r.collectionModel === 'platform' ? 'Platform Collection (Model A)' : 'Organizer Collection (Model B)'],
                        ['Payment Status', r.paymentStatus],
                        ['Timestamp', r.timestamp],
                      ],
                    })
                  }
                />
              )}

              {summaryTab === 'transactions' && (
                <DataTable
                  columns={txnColumns}
                  rows={snapshot.tables.recentTransactions.rows}
                  rowKey={(r) => r.txnRef}
                  status={snapshot.tables.recentTransactions.status}
                  unavailableReason={snapshot.tables.recentTransactions.reason}
                  emptyTitle="No transactions available"
                  emptyDescription="No payment transactions were found for the active filters."
                  errorMessage={snapshot.tables.recentTransactions.errorMessage}
                  onRetry={() => void load()}
                />
              )}

              {summaryTab === 'refunds' && (
                <DataTable
                  columns={refundColumns}
                  rows={snapshot.tables.recentRefunds.rows}
                  rowKey={(r) => r.refundRef}
                  status={snapshot.tables.recentRefunds.status}
                  unavailableReason={snapshot.tables.recentRefunds.reason}
                  emptyTitle="No refund records"
                  emptyDescription="No refunds have been requested or settled in this window."
                  errorMessage={snapshot.tables.recentRefunds.errorMessage}
                  onRetry={() => void load()}
                />
              )}

              {summaryTab === 'payouts' && (
                <DataTable
                  columns={payoutColumns}
                  rows={snapshot.tables.recentPayouts.rows}
                  rowKey={(r) => r.payoutRef}
                  status={snapshot.tables.recentPayouts.status}
                  unavailableReason={snapshot.tables.recentPayouts.reason}
                  emptyTitle="No payout records"
                  emptyDescription="No organizer settlements scheduled or completed in this window."
                  errorMessage={snapshot.tables.recentPayouts.errorMessage}
                  onRetry={() => void load()}
                />
              )}
            </article>

            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Recent Platform Activity</h3>
                <Link to="/live-activity" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  Full feed
                </Link>
              </div>
              {snapshot.recentActivity.status === 'error' ? (
                <ErrorState
                  title="Activity feed failed"
                  message={snapshot.recentActivity.errorMessage ?? 'Unable to load activity events.'}
                  onRetry={() => void load()}
                />
              ) : snapshot.recentActivity.status === 'unavailable' ? (
                <UnavailableState
                  title="Activity source unavailable"
                  reason={snapshot.recentActivity.reason ?? 'Activity stream source not connected.'}
                />
              ) : snapshot.recentActivity.status === 'empty' ? (
                <EmptyState
                  title="No activity recorded"
                  description="No platform activity events exist for this window."
                />
              ) : (
                <div className="feed-list">
                  {snapshot.recentActivity.rows.map((act) => (
                    <div key={act.id} className="feed-item">
                      <div>
                        <div className="type-callout" style={{ color: 'var(--text-primary)' }}>{act.summary}</div>
                        <div className="type-footnote">
                          <span className="mono">{act.entityRef}</span> · {act.actor}
                        </div>
                      </div>
                      <span className="type-footnote" style={{ whiteSpace: 'nowrap' }}>{act.timestamp}</span>
                    </div>
                  ))}
                </div>
              )}
            </article>
          </section>

          {/* Row 9: Alerts, System Health & Permission-Filtered Quick Actions */}
          <section className="grid-split-2" aria-label="Alerts and system health">
            <article className="tw-card">
              <div className="kpi-card-top">
                <h3 className="type-headline">Alerts &amp; Exceptions</h3>
                <Link to="/alerts" className="tw-link" style={{ fontSize: 'var(--type-footnote-size)' }}>
                  Alerts Center
                </Link>
              </div>
              {snapshot.alerts.status === 'error' ? (
                <ErrorState
                  title="Alerts stream failed"
                  message={snapshot.alerts.errorMessage ?? 'Unable to fetch operational exceptions.'}
                  onRetry={() => void load()}
                />
              ) : snapshot.alerts.status === 'unavailable' ? (
                <UnavailableState
                  title="Alert stream unavailable"
                  reason={snapshot.alerts.reason ?? 'No active alert stream connected.'}
                />
              ) : snapshot.alerts.status === 'empty' ? (
                <EmptyState
                  title="No active exceptions"
                  description="No critical operational anomalies detected."
                />
              ) : (
                <div className="feed-list">
                  {snapshot.alerts.rows.map((al) => (
                    <div key={al.id} className="feed-item">
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                          <StatusBadge
                            tone={al.severity === 'critical' ? 'danger' : al.severity === 'warning' ? 'warning' : 'info'}
                            label={al.severity === 'critical' ? 'Critical' : 'Warning'}
                          />
                          <strong className="type-callout" style={{ color: 'var(--text-primary)' }}>{al.title}</strong>
                        </div>
                        <p className="type-footnote">{al.description}</p>
                        <div className="type-footnote">
                          Entity: <span className="mono">{al.relatedEntity}</span> · {al.detectedAt}
                        </div>
                      </div>
                      <Link to={al.destinationPath} className="tw-link" style={{ fontSize: 'var(--type-footnote-size)', whiteSpace: 'nowrap' }}>
                        Investigate
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </article>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
              <article className="tw-card">
                <div className="kpi-card-top">
                  <h3 className="type-headline">System Health</h3>
                  <StatusBadge
                    tone={snapshot.systemHealth.status === 'error' ? 'danger' : snapshot.systemHealth.monitored ? 'success' : 'neutral'}
                    label={snapshot.systemHealth.status === 'error' ? 'Error' : snapshot.systemHealth.monitored ? 'Healthy' : 'Not Monitored'}
                  />
                </div>
                {snapshot.systemHealth.status === 'error' ? (
                  <ErrorState
                    title="Health check failed"
                    message={snapshot.systemHealth.errorMessage ?? snapshot.systemHealth.message}
                    onRetry={() => void load()}
                  />
                ) : (
                  <div className="tw-recessed" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-3)' }}>
                    <ServerOff size={18} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
                    <div>
                      <div className="type-callout" style={{ color: 'var(--text-primary)' }}>
                        {snapshot.systemHealth.monitored ? 'Health Telemetry Connected' : 'Health Telemetry Unconnected'}
                      </div>
                      <p className="type-footnote" style={{ marginTop: 'var(--space-1)' }}>{snapshot.systemHealth.message}</p>
                    </div>
                  </div>
                )}
              </article>

              <article className="tw-card">
                <div className="kpi-card-top">
                  <h3 className="type-headline">Quick Actions ({user.roleLabel})</h3>
                  <span className="type-footnote">Permission-scoped</span>
                </div>
                <div className="quick-actions-grid">
                  {quickActions.map((nav) => (
                    <Link key={nav.id} to={`${nav.path}${filterQueryString}`} className="quick-action-link">
                      <span>{nav.label}</span>
                      <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </article>
            </div>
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
            <div className="mini-stat"><span className="type-footnote">Formula</span><span className="mono type-footnote" style={{ color: 'var(--text-primary)' }}>{metricSpec.formula}</span></div>
            <div className="mini-stat"><span className="type-footnote">Date Basis</span><span>{metricSpec.dateBasis}</span></div>
            <div className="mini-stat"><span className="type-footnote">Currency</span><span>{metricSpec.currency}</span></div>
            <div className="mini-stat"><span className="type-footnote">Collection Model</span><span>{metricSpec.collectionModel}</span></div>
            <div className="mini-stat"><span className="type-footnote">Update Frequency</span><span>{metricSpec.updateFrequency}</span></div>
            <div className="tw-recessed" style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)' }}>
              <AlertCircle size={16} strokeWidth={1.5} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden="true" />
              <div>
                <div className="type-callout" style={{ color: 'var(--text-primary)' }}>Notes &amp; Exclusions</div>
                <p className="type-footnote">{metricSpec.limitations}</p>
              </div>
            </div>
          </div>
        )}
      </DetailDrawer>

      {/* Masked Record Inspection Drawer */}
      <DetailDrawer
        open={Boolean(selectedRecord)}
        title={selectedRecord?.title ?? 'Record'}
        subtitle={selectedRecord?.subtitle}
        onClose={() => setSelectedRecord(null)}
      >
        {selectedRecord?.fields.map(([k, v]) => (
          <div key={k} className="mini-stat">
            <span className="type-footnote">{k}</span>
            <strong className="type-callout" style={{ color: 'var(--text-primary)' }}>{v}</strong>
          </div>
        ))}
      </DetailDrawer>
    </div>
  );
}
