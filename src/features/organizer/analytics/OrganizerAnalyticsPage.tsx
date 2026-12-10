import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Eye } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, XAxis, YAxis } from 'recharts';
import { Button } from '../../../components/ui/Button';
import { ChartCard } from '../../../components/ui/ChartCard';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '../../../components/ui/chart';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { DetailDrawer } from '../../../components/ui/DetailDrawer';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../../../components/ui/SummaryKpiGrid';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import {
  getOrganizerAnalytics,
  getOrganizerEventAnalytics,
} from '../../../services/organizer/analyticsApi';
import type { OrganizerAnalyticsSummary, ZoneAnalyticsItem } from '../../../types/organizer';
import { formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

const ANALYTICS_CHART_CONFIG: ChartConfig = {
  sold: { label: 'Tickets Sold', color: 'var(--chart-collected)' },
  hold: { label: 'On Hold / Comp', color: 'var(--chart-payable)' },
  available: { label: 'Available', color: 'var(--status-info-dot)' },
};

type EventAnalyticsRow = OrganizerAnalyticsSummary['events'][number];

export function OrganizerAnalyticsPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { token } = useOrganizerAuth();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [summary, setSummary] = useState<OrganizerAnalyticsSummary | null>(null);
  const [search, setSearch] = useState('');

  const [selectedEventName, setSelectedEventName] = useState('');
  const [zoneSheetOpen, setZoneSheetOpen] = useState(false);
  const [zonesLoading, setZonesLoading] = useState(false);
  const [zoneRows, setZoneRows] = useState<ZoneAnalyticsItem[]>([]);

  const loadAnalytics = useCallback(async () => {
    setStatus('loading');
    setErrorMsg('');
    setIsUnauthorized(false);
    const res = await getOrganizerAnalytics({ token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (!res.ok) {
      setStatus('error');
      setErrorMsg(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      return;
    }
    const raw = res.data?.data ?? res.data;
    setSummary({
      totalEvents: Number(raw?.totalEvents ?? 0),
      totalZones: Number(raw?.totalZones ?? 0),
      capacity: Number(raw?.capacity ?? 0),
      ticketsSold: Number(raw?.ticketsSold ?? 0),
      availableTickets: Number(raw?.availableTickets ?? 0),
      holdTickets: Number(raw?.holdTickets ?? 0),
      freeTickets: Number(raw?.freeTickets ?? 0),
      events: Array.isArray(raw?.events) ? raw.events : [],
    });
    setStatus('ready');
  }, [token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  async function openEventBreakdown(eventId: string, eventName: string) {
    setSelectedEventName(eventName);
    setZoneSheetOpen(true);
    setZonesLoading(true);
    const res = await getOrganizerEventAnalytics(eventId, { token, baseUrlOverride, fetchImpl });
    setZonesLoading(false);
    setZoneRows(res.ok ? res.data?.data ?? res.data?.zones ?? [] : []);
  }

  const metricStatus = status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'unavailable';

  const kpiMetrics: SimpleKpiMetric[] = useMemo(() => {
    const s = summary;
    return [
      { id: 'an-events', label: 'Total Events', value: s ? formatNumber(s.totalEvents) : null, status: metricStatus, sublabel: `${s ? formatNumber(s.totalZones) : 0} zones configured` },
      { id: 'an-cap', label: 'Total Capacity', value: s ? formatNumber(s.capacity) : null, status: metricStatus, sublabel: `Sold: ${s ? formatNumber(s.ticketsSold) : 0}` },
      { id: 'an-avail', label: 'Available Inventory', value: s ? formatNumber(s.availableTickets) : null, status: metricStatus, anomaly: Boolean(s && s.availableTickets < 0), sublabel: `Hold: ${s ? formatNumber(s.holdTickets) : 0}` },
      { id: 'an-free', label: 'Complimentary Passes', value: s ? formatNumber(s.freeTickets) : null, status: metricStatus, sublabel: 'Free / promotional stock' },
    ];
  }, [summary, metricStatus]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (summary?.events ?? []).filter((e) => !q || e.eventName.toLowerCase().includes(q));
  }, [summary, search]);

  const columns: TableColumn<EventAnalyticsRow>[] = [
    {
      key: 'eventName',
      header: 'Event',
      minWidth: 220,
      sortValue: (e) => e.eventName,
      render: (e) => (
        <div>
          <div className="tw-cell-primary">{e.eventName}</div>
          <div className="tw-cell-meta">{e.zonesCount} zones</div>
        </div>
      ),
    },
    { key: 'capacity', header: 'Capacity', align: 'right', sortValue: (e) => e.capacity, render: (e) => <span className="tabular">{formatNumber(e.capacity)}</span> },
    { key: 'sold', header: 'Sold', align: 'right', sortValue: (e) => e.sold, render: (e) => <span className="tabular">{formatNumber(e.sold)}</span> },
    { key: 'hold', header: 'Hold', align: 'right', sortValue: (e) => e.hold, render: (e) => <span className="tabular">{formatNumber(e.hold)}</span> },
    {
      key: 'available',
      header: 'Available',
      align: 'right',
      sortValue: (e) => e.available,
      render: (e) => (
        <span className="tabular tw-cell-nowrap" style={{ color: e.available < 0 ? 'var(--danger)' : undefined, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          {e.available < 0 && <AlertTriangle size={12} aria-hidden="true" />}
          {formatNumber(e.available)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Zones',
      render: (e) => (
        <Button size="sm" variant="tertiary" onClick={(ev) => { ev.stopPropagation(); void openEventBreakdown(e.eventId, e.eventName); }}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Inspect Zones</span>
        </Button>
      ),
    },
  ];

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Event Operations', to: '/organizer/analytics' }, { label: 'Organizer Analytics' }]}
        title="Organizer Analytics"
        subtitle="Authoritative organization capacity, ticket velocity, and per-zone inventory breakdown."
        lastUpdated={lastUpdated}
        onRefresh={() => void loadAnalytics()}
        refreshing={status === 'loading'}
      />

      {status === 'loading' ? (
        <div className="tw-card"><LoadingSkeleton lines={4} /></div>
      ) : status === 'error' ? (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Organizer Analytics"
          message={errorMsg}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadAnalytics()}
        />
      ) : summary && (
        <>
          <SummaryKpiGrid metrics={kpiMetrics} />

          <ChartCard
            title="Event Ticket Distribution"
            summary="Comparison of sold, held, and remaining ticket inventory across active events."
            status={summary.events.length === 0 ? 'empty' : 'ready'}
            chartView={
              <ChartContainer config={ANALYTICS_CHART_CONFIG} minHeight={240}>
                <BarChart data={summary.events} margin={{ top: 8, right: 16, left: 4, bottom: 8 }}>
                  <CartesianGrid stroke="var(--chart-grid)" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="eventName" tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis-text)', fontSize: 12 }} />
                  <YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--chart-axis-text)', fontSize: 12 }} />
                  <ChartTooltip content={<ChartTooltipContent />} />
                  <Legend />
                  <Bar dataKey="sold" name="Sold" fill="var(--chart-collected)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="hold" name="Hold" fill="var(--chart-payable)" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="available" name="Available" fill="var(--status-info-dot)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ChartContainer>
            }
            tableView={
              <DataTable
                viewId="organizer.analyticsChartTable"
                columns={columns}
                rows={summary.events}
                rowKey={(e) => e.eventId}
                status={summary.events.length === 0 ? 'empty' : 'ready'}
                onRowClick={(e) => void openEventBreakdown(e.eventId, e.eventName)}
              />
            }
          />

          <section className="tw-card">
            <DataTable
              viewId="organizer.analyticsEvents"
              cardColumns={2}
              columns={columns}
              rows={filteredEvents}
              rowKey={(e) => e.eventId}
              status={filteredEvents.length === 0 ? 'empty' : 'ready'}
              searchQuery={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search event analytics..."
              emptyTitle="No event analytics found"
              onRowClick={(e) => void openEventBreakdown(e.eventId, e.eventName)}
            />
          </section>
        </>
      )}

      <DetailDrawer
        open={zoneSheetOpen}
        title={selectedEventName || 'Zone Analytics'}
        subtitle="Zone-level capacity & remaining balance breakdown"
        onClose={() => setZoneSheetOpen(false)}
      >
        {zonesLoading ? (
          <LoadingSkeleton lines={3} />
        ) : zoneRows.length === 0 ? (
          <p className="type-body" style={{ color: 'var(--text-secondary)' }}>No zone analytics returned.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            {zoneRows.map((z) => (
              <div key={z.zoneId} className="tw-card tw-card-compact" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <div className="type-headline">{z.zoneName}</div>
                  <StatusBadge {...resolveModuleStatus('ticket', z.status || 'active')} />
                </div>
                <div className="type-footnote" style={{ color: 'var(--text-secondary)', display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  <span>Cap: <strong className="tabular">{formatNumber(z.capacity)}</strong></span>
                  <span>Sold: <strong className="tabular">{formatNumber(z.sold)}</strong></span>
                  <span>Hold: <strong className="tabular">{formatNumber(z.hold)}</strong></span>
                  <span style={{ color: z.available < 0 ? 'var(--danger)' : undefined }}>
                    Avail: <strong className="tabular">{formatNumber(z.available)}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
