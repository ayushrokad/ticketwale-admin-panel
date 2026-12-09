import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { SegmentedControl } from '../components/ui/controls/SegmentedControl';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { BookingStatusBarChart } from '../charts/BookingStatusBarChart';
import { MultiLineFinancialChart } from '../charts/MultiLineFinancialChart';
import { PlatformTrendChart } from '../charts/PlatformTrendChart';
import { RankedComparisonBars } from '../charts/RankedComparisonBars';
import { useAsyncResource } from '../hooks/useAsyncResource';
import type { BookingStatusSlice, CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';

type AnalyticsSection =
  | 'business'
  | 'financial'
  | 'bookings'
  | 'events'
  | 'organizations'
  | 'customers'
  | 'gates';

interface AnalyticsApiResponse {
  metrics?: Record<string, number | string | null>;
  financialSeries?: FinancialSeriesPoint[];
  rankedSeries?: Array<{ label: string; value: number; max: number; displayValue: string }>;
  bookingStats?: {
    attempts: number;
    confirmed: number;
    partialRefunds: number;
    conversionRate: string | null;
    abandonmentRate: string | null;
    ticketsPerBooking: string | null;
    distribution: BookingStatusSlice[];
  };
  topCities?: Array<{ city: string; bookings: number; gmv: number }>;
}

const VALID_SECTIONS: AnalyticsSection[] = [
  'business',
  'financial',
  'bookings',
  'events',
  'organizations',
  'customers',
  'gates',
];

const SECTION_KPI_SPECS: Record<AnalyticsSection, Array<{ key: string; label: string; isMoney?: boolean; isPct?: boolean }>> = {
  business: [
    { key: 'gmv', label: 'GMV', isMoney: true },
    { key: 'platformRevenue', label: 'Platform Revenue', isMoney: true },
    { key: 'bookingGrowthPct', label: 'Booking Growth', isPct: true },
    { key: 'ticketSales', label: 'Ticket Sales' },
    { key: 'organizationGrowthPct', label: 'Organization Growth', isPct: true },
    { key: 'customerGrowthPct', label: 'Customer Growth', isPct: true },
  ],
  financial: [
    { key: 'gmv', label: 'GMV', isMoney: true },
    { key: 'platformCollection', label: 'Platform Collection (A)', isMoney: true },
    { key: 'organizerCollection', label: 'Organizer Collection (B)', isMoney: true },
    { key: 'platformRevenue', label: 'Platform Revenue', isMoney: true },
    { key: 'commissionAssessed', label: 'Commission Assessed', isMoney: true },
    { key: 'commissionCollected', label: 'Commission Collected', isMoney: true },
    { key: 'commissionReceivable', label: 'Commission Receivable', isMoney: true },
  ],
  bookings: [
    { key: 'confirmed', label: 'Confirmed Bookings' },
    { key: 'failed', label: 'Failed Bookings' },
    { key: 'pending', label: 'Pending Bookings' },
    { key: 'aov', label: 'Average Order Value', isMoney: true },
    { key: 'conversionRate', label: 'Conversion Rate', isPct: true },
    { key: 'paymentSuccessRate', label: 'Payment Success Rate', isPct: true },
  ],
  events: [
    { key: 'totalEvents', label: 'Total Events' },
    { key: 'publishedEvents', label: 'Published Events' },
    { key: 'upcomingEvents', label: 'Upcoming Events' },
    { key: 'soldOutEvents', label: 'Sold-out Events' },
    { key: 'avgSellThrough', label: 'Avg Sell-Through', isPct: true },
    { key: 'capacityUtilization', label: 'Capacity Utilization', isPct: true },
  ],
  organizations: [
    { key: 'totalOrganizations', label: 'Total Organizations' },
    { key: 'activeOrganizations', label: 'Active Organizations' },
    { key: 'newOrganizations', label: 'New Organizations' },
    { key: 'orgsWithEvents', label: 'Organizations With Events' },
    { key: 'avgEventsPerOrg', label: 'Avg Events / Org' },
  ],
  customers: [
    { key: 'totalCustomers', label: 'Total Customers' },
    { key: 'newCustomers', label: 'New Customers' },
    { key: 'activeCustomers', label: 'Active Customers' },
    { key: 'firstTimeBuyers', label: 'First-Time Buyers' },
    { key: 'returningBuyers', label: 'Returning Buyers' },
    { key: 'repeatRate', label: 'Repeat Rate', isPct: true },
  ],
  gates: [
    { key: 'totalCheckIns', label: 'Total Check-ins' },
    { key: 'checkInRate', label: 'Check-in Rate', isPct: true },
    { key: 'remainingAttendees', label: 'Remaining Eligible' },
    { key: 'successfulScans', label: 'Successful Scans' },
    { key: 'rejectedScans', label: 'Rejected Scans' },
  ],
};

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'dateRange', label: 'Date range', type: 'select', options: [{ value: 'last_7d', label: 'Last 7 days' }, { value: 'last_30d', label: 'Last 30 days' }, { value: 'last_90d', label: 'Last 90 days' }] },
  { key: 'comparison', label: 'Comparison', type: 'select', options: [{ value: 'previous_period', label: 'Previous period' }, { value: 'previous_year', label: 'Previous year' }, { value: 'none', label: 'None' }] },
  { key: 'collectionModel', label: 'Collection model', type: 'select', options: [{ value: 'all', label: 'All (Separated)' }, { value: 'platform', label: 'Platform (A)' }, { value: 'organizer', label: 'Organizer (B)' }] },
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organization' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event' },
  { key: 'category', label: 'Category', type: 'text', placeholder: 'Category' },
  { key: 'geography', label: 'Geography', type: 'text', placeholder: 'City / Country' },
  { key: 'currency', label: 'Currency', type: 'select', options: [{ value: 'INR', label: 'INR (₹)' }, { value: 'USD', label: 'USD ($)' }, { value: 'AED', label: 'AED (د.إ)' }] },
];

export function PlatformAnalyticsPage() {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('analytics', 'export');

  const initial: AnalyticsSection = VALID_SECTIONS.includes(section as AnalyticsSection)
    ? (section as AnalyticsSection)
    : 'business';

  const [activeTab, setActiveTab] = useState<AnalyticsSection>(initial);
  const [filterVals, setFilterVals] = useState<Record<string, string>>({ dateRange: 'last_30d', currency: 'INR' });
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  useEffect(() => {
    if (section && VALID_SECTIONS.includes(section as AnalyticsSection)) {
      setActiveTab(section as AnalyticsSection);
    }
  }, [section]);

  const currency = (filterVals.currency || 'INR') as CurrencyCode;

  const res = useAsyncResource<AnalyticsApiResponse>(
    `/api/super-admin/analytics/${activeTab}`,
    { ...filterVals, granularity },
    'Analytics data source is not connected.',
    {}
  );

  function switchTab(next: AnalyticsSection) {
    setActiveTab(next);
    navigate(next === 'business' ? '/platform-analytics' : `/platform-analytics/${next}`);
  }

  const kpis: SimpleKpiMetric[] = SECTION_KPI_SPECS[activeTab].map((spec) => {
    const raw = res.data?.metrics?.[spec.key];
    if (spec.isMoney && !canSeeMoney) {
      return { id: spec.key, label: spec.label, value: null, status: 'restricted' };
    }
    if (res.status === 'error') {
      return { id: spec.key, label: spec.label, value: null, status: 'error' };
    }
    if (res.status !== 'ready' || raw === undefined || raw === null) {
      return { id: spec.key, label: spec.label, value: null, status: 'unavailable' };
    }
    const num = Number(raw);
    const display = spec.isMoney
      ? formatCurrency(num, currency, true)
      : spec.isPct
        ? `${num}%`
        : formatNumber(num);
    return { id: spec.key, label: spec.label, value: display, status: 'ready' };
  });

  const tabs: SubNavTabItem<AnalyticsSection>[] = [
    { id: 'business', label: 'Business Overview' },
    { id: 'financial', label: 'Financial Analytics' },
    { id: 'bookings', label: 'Booking Analytics' },
    { id: 'events', label: 'Event Analytics' },
    { id: 'organizations', label: 'Organization Analytics' },
    { id: 'customers', label: 'Customer Analytics' },
    { id: 'gates', label: 'Gate Analytics' },
  ];

  const seriesPoints = res.data?.financialSeries ?? [];
  const rankedPoints = res.data?.rankedSeries ?? [];
  const bookingStats = res.data?.bookingStats;
  const topCities = res.data?.topCities ?? [];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      `ticketwale-analytics-${activeTab}.csv`,
      ['Metric', 'Value'],
      kpis.map((k) => [k.label, k.value ?? '—'])
    );
    pushToast({ tone: 'success', title: 'Analytics snapshot exported' });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Insights' }, { label: 'Platform Analytics' }]}
        title="Platform Analytics"
        subtitle="Cross-platform multi-domain analytics with hybrid financial separation, granularity controls, and chart/data-table exports."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        secondaryActions={
          <SegmentedControl<'daily' | 'weekly' | 'monthly'>
            value={granularity}
            ariaLabel="Time granularity"
            onChange={setGranularity}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
              { value: 'monthly', label: 'Monthly' },
            ]}
          />
        }
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Analytics</span>
            </Button>
          ) : undefined
        }
      />

      <SubNavTabs tabs={tabs} activeTab={activeTab} onChange={switchTab} ariaLabel="Analytics sections" />

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({ dateRange: 'last_30d', currency: 'INR' })}
      />

      <SummaryKpiGrid metrics={kpis} />

      <div className="grid-split-2">
        {activeTab === 'bookings' ? (
          <ChartCard
            title="Booking Performance & Status Distribution"
            summary={
              bookingStats
                ? `${formatNumber(bookingStats.confirmed)} confirmed of ${formatNumber(bookingStats.attempts)} attempts${bookingStats.ticketsPerBooking ? ` · Avg ${bookingStats.ticketsPerBooking} tickets/booking.` : '.'}`
                : 'Confirmed, pending, failed, cancelled, and refunded booking breakdown.'
            }
            status={res.status === 'error' ? 'error' : res.status === 'unavailable' ? 'unavailable' : (bookingStats?.distribution?.length ?? 0) > 0 ? 'ready' : 'empty'}
            unavailableReason={res.unavailableReason}
            emptyReason="No booking status breakdown records exist for the selected range."
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            chartView={
              bookingStats ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                  <BookingStatusBarChart slices={bookingStats.distribution} currency={currency} canSeeMoney={canSeeMoney} />
                  <div className="tw-separator-top metric-strip-grid">
                    <div className="mini-stat"><span className="type-footnote">Partial Refunds</span><strong className="tabular">{formatNumber(bookingStats.partialRefunds)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Conversion Rate</span><strong>{bookingStats.conversionRate ?? '—'}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Abandonment Rate</span><strong>{bookingStats.abandonmentRate ?? '—'}</strong></div>
                  </div>
                </div>
              ) : null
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
                  {(bookingStats?.distribution ?? []).map((s) => (
                    <tr key={s.status}>
                      <td>{s.status}</td>
                      <td className="num">{formatNumber(s.count)}</td>
                      <td className="num">{canSeeMoney ? formatCurrency(s.value, currency) : '••••'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        ) : activeTab === 'business' || activeTab === 'financial' ? (
          <ChartCard
            title={`${tabs.find((t) => t.id === activeTab)?.label ?? 'Analytics'} Trend`}
            summary={`Time-series trend at ${granularity} granularity using actual verified records only.`}
            status={!canSeeMoney ? 'unavailable' : res.status === 'error' ? 'error' : seriesPoints.length > 0 ? 'ready' : 'empty'}
            unavailableReason={!canSeeMoney ? 'Financial charts are restricted to Executive and Finance roles.' : res.unavailableReason}
            emptyReason={`No ${activeTab} trend records exist for the selected range.`}
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            chartView={<MultiLineFinancialChart points={seriesPoints} currency={currency} />}
            tableView={
              <table className="tw-table">
                <thead><tr><th>Period</th><th className="num">GMV</th><th className="num">Platform Cash</th><th className="num">Organizer Value</th></tr></thead>
                <tbody>
                  {seriesPoints.map((pt) => (
                    <tr key={pt.label}><td>{pt.label}</td><td className="num">{formatCurrency(pt.gmv, currency)}</td><td className="num">{formatCurrency(pt.platformCollectedCash, currency)}</td><td className="num">{formatCurrency(pt.organizerCollectedValue, currency)}</td></tr>
                  ))}
                </tbody>
              </table>
            }
          />
        ) : (
          <ChartCard
            title={`${tabs.find((t) => t.id === activeTab)?.label ?? 'Analytics'} Volume Trend`}
            summary={`Time-series volume at ${granularity} granularity using verified order counts.`}
            status={res.status === 'error' ? 'error' : seriesPoints.some((p) => p.bookings !== null && p.bookings !== undefined) ? 'ready' : 'empty'}
            unavailableReason={res.unavailableReason}
            emptyReason={`No ${activeTab} trend records exist for the selected range.`}
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            chartView={
              <PlatformTrendChart
                points={seriesPoints}
                metric={activeTab === 'events' ? 'ticketsSold' : 'bookings'}
                currency={currency}
              />
            }
            tableView={
              <table className="tw-table">
                <thead>
                  <tr>
                    <th>Period</th>
                    <th className="num">{activeTab === 'events' ? 'Tickets Sold' : 'Bookings'}</th>
                  </tr>
                </thead>
                <tbody>
                  {seriesPoints.map((pt) => (
                    <tr key={pt.label}>
                      <td>{pt.label}</td>
                      <td className="num">
                        {formatNumber(
                          activeTab === 'events' ? (pt.ticketsSold ?? 0) : (pt.bookings ?? 0)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />
        )}

        <ChartCard
          title={
            activeTab === 'customers'
              ? 'Customer Geographic Breakdown'
              : `${tabs.find((t) => t.id === activeTab)?.label ?? 'Analytics'} Breakdown`
          }
          summary={
            activeTab === 'customers'
              ? 'Top cities ranked by verified booking volume.'
              : 'Category, organization, geography, or gate distribution for the active selection.'
          }
          status={
            res.status === 'error'
              ? 'error'
              : activeTab === 'customers' && topCities.length > 0
                ? 'ready'
                : rankedPoints.length > 0
                  ? 'ready'
                  : 'empty'
          }
          emptyReason={`No distribution breakdown records exist for ${activeTab}.`}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          chartView={
            <RankedComparisonBars
              items={
                activeTab === 'customers' && topCities.length > 0
                  ? topCities.map((c) => ({
                      label: c.city,
                      value: c.bookings,
                      max: Math.max(...topCities.map((x) => x.bookings), 1),
                      displayValue: `${formatNumber(c.bookings)} bookings`,
                    }))
                  : rankedPoints
              }
            />
          }
          tableView={
            <table className="tw-table">
              <thead><tr><th>{activeTab === 'customers' ? 'City' : 'Segment'}</th><th className="num">Value</th></tr></thead>
              <tbody>
                {(activeTab === 'customers' && topCities.length > 0
                  ? topCities.map((c) => ({ label: c.city, displayValue: `${formatNumber(c.bookings)} bookings` }))
                  : rankedPoints
                ).map((rp) => (
                  <tr key={rp.label}><td>{rp.label}</td><td className="num">{rp.displayValue}</td></tr>
                ))}
              </tbody>
            </table>
          }
        />
      </div>
    </div>
  );
}
