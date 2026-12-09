import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { ModuleFilterBar, type ModuleFilterField } from '../../../components/ui/ModuleFilterBar';
import { PageHeader } from '../../../components/ui/PageHeader';
import { RecordCard } from '../../../components/ui/RecordCard';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../../../components/ui/SummaryKpiGrid';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import type { OrganizerEventRecord } from '../../../types/organizer';
import { exportRowsToCsv } from '../../../utils/exportCsv';
import { formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

const EVENT_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'status',
    label: 'Event status',
    type: 'select',
    options: [
      { value: 'draft', label: 'Draft' },
      { value: 'published', label: 'Published' },
      { value: 'upcoming', label: 'Upcoming' },
      { value: 'ongoing', label: 'Ongoing' },
      { value: 'completed', label: 'Completed' },
      { value: 'cancelled', label: 'Cancelled' },
    ],
  },
  {
    key: 'category',
    label: 'Category',
    type: 'text',
    placeholder: 'Music, Festival, Comedy...',
  },
  {
    key: 'city',
    label: 'City',
    type: 'text',
    placeholder: 'Mumbai, Goa...',
  },
];

export function OrganizerEventsPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { token, can } = useOrganizerAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [events, setEvents] = useState<OrganizerEventRecord[]>([]);
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});

  const loadEvents = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    setIsUnauthorized(false);
    const res = await getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (!res.ok) {
      setErrorMessage(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      setStatus(res.isUnavailable ? 'unavailable' : 'error');
      return;
    }
    const list = res.data?.data ?? res.data?.events ?? [];
    setEvents(Array.isArray(list) ? list : []);
    setStatus('ready');
  }, [token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadEvents();
  }, [loadEvents]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const st = (filterVals.status ?? '').trim().toLowerCase();
    const cat = (filterVals.category ?? '').trim().toLowerCase();
    const city = (filterVals.city ?? '').trim().toLowerCase();

    return events.filter((ev) => {
      if (st && ev.status.toLowerCase() !== st) return false;
      if (cat && !ev.category.toLowerCase().includes(cat)) return false;
      if (city && !`${ev.city ?? ''} ${ev.venueName}`.toLowerCase().includes(city)) return false;
      if (q) {
        const hay = `${ev.name} ${ev.category} ${ev.venueName} ${ev.city ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, search, filterVals]);

  const summaryMetrics: SimpleKpiMetric[] = useMemo(() => {
    const total = events.length;
    const active = events.filter((e) => e.status === 'ongoing' || e.status === 'published').length;
    const draft = events.filter((e) => e.status === 'draft').length;
    const totalSold = events.reduce((acc, e) => acc + (e.ticketsSold ?? 0), 0);
    const metricStatus = status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'unavailable';
    return [
      { id: 'org-ev-total', label: 'Total Events', value: status === 'ready' ? formatNumber(total) : null, status: metricStatus, sublabel: 'Across organization', tooltip: 'Total events configured in this organization' },
      { id: 'org-ev-live', label: 'Published / Ongoing', value: status === 'ready' ? formatNumber(active) : null, status: metricStatus, sublabel: 'Visible to ticket buyers', tooltip: 'Currently published or ongoing events' },
      { id: 'org-ev-draft', label: 'Draft Events', value: status === 'ready' ? formatNumber(draft) : null, status: metricStatus, sublabel: 'Requires zone before publish', tooltip: 'Unpublished draft events' },
      { id: 'org-ev-sold', label: 'Tickets Sold', value: status === 'ready' ? formatNumber(totalSold) : null, status: metricStatus, sublabel: 'Combined event volume', tooltip: 'Total confirmed paid/issued tickets across events' },
    ];
  }, [events, status]);

  function handleExportCsv() {
    exportRowsToCsv(
      'ticketwale-organizer-events.csv',
      ['Event', 'Category', 'Venue', 'Start Date', 'End Date', 'Status', 'Zones', 'Capacity', 'Tickets Sold'],
      filteredEvents.map((ev) => [
        ev.name,
        ev.category,
        ev.venueName,
        ev.startDate,
        ev.endDate,
        ev.status,
        String(ev.zoneCount ?? 0),
        String(ev.totalCapacity ?? 0),
        String(ev.ticketsSold ?? 0),
      ])
    );
  }

  const columns: TableColumn<OrganizerEventRecord>[] = [
    {
      key: 'name',
      header: 'Event',
      minWidth: 230,
      sortValue: (ev) => ev.name,
      render: (ev) => (
        <div>
          <div className="tw-cell-primary">{ev.name}</div>
          <div className="tw-cell-meta">
            <span>{ev.category}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'venue',
      header: 'Venue & Location',
      minWidth: 195,
      sortValue: (ev) => ev.venueName,
      render: (ev) => (
        <div>
          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{ev.venueName}</div>
          {(ev.city || ev.state) && (
            <div className="tw-cell-meta">{[ev.city, ev.state].filter(Boolean).join(', ')}</div>
          )}
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Schedule',
      minWidth: 165,
      sortValue: (ev) => ev.startDate,
      render: (ev) => (
        <div>
          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }} className="tabular">{ev.startDate}</div>
          <div className="tw-cell-meta tabular">Ends {ev.endDate}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (ev) => ev.status,
      render: (ev) => (
        <div className="tw-cell-nowrap">
          <StatusBadge {...resolveModuleStatus('event', ev.status)} />
        </div>
      ),
    },
    {
      key: 'zones',
      header: 'Zones',
      align: 'right',
      sortValue: (ev) => ev.zoneCount ?? 0,
      render: (ev) => <span className="tabular tw-cell-nowrap">{formatNumber(ev.zoneCount ?? 0)}</span>,
    },
    {
      key: 'cap',
      header: 'Capacity / Sold',
      align: 'right',
      sortValue: (ev) => ev.ticketsSold ?? 0,
      render: (ev) => (
        <span className="tabular tw-cell-nowrap">
          {formatNumber(ev.ticketsSold ?? 0)} / {formatNumber(ev.totalCapacity ?? 0)}
        </span>
      ),
    },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortValue: (ev) => (ev.totalCapacity ?? 0) - (ev.ticketsSold ?? 0),
      render: (ev) => {
        const avail = Math.max(0, (ev.totalCapacity ?? 0) - (ev.ticketsSold ?? 0));
        return <span className="tabular tw-cell-nowrap">{formatNumber(avail)}</span>;
      },
    },
    {
      key: 'sellthrough',
      header: 'Sell-Through',
      align: 'right',
      sortValue: (ev) =>
        ev.totalCapacity && ev.totalCapacity > 0
          ? Math.round(((ev.ticketsSold ?? 0) / ev.totalCapacity) * 100)
          : -1,
      render: (ev) => {
        const pct =
          ev.totalCapacity && ev.totalCapacity > 0
            ? `${Math.round(((ev.ticketsSold ?? 0) / ev.totalCapacity) * 100)}%`
            : '—';
        return <span className="tabular tw-cell-nowrap">{pct}</span>;
      },
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (ev) => (
        <div className="tw-cell-nowrap">
          <Button
            size="sm"
            variant="tertiary"
            onClick={(e) => {
              e.stopPropagation();
              navigate(`/organizer/events/${ev.id}`);
            }}
          >
            <Eye size={14} strokeWidth={1.5} aria-hidden="true" /> View
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Event Operations', to: '/organizer/events' }, { label: 'Events' }]}
        title="Events"
        subtitle="Manage event lifecycles, publishing eligibility, zones, and ticket inventory."
        lastUpdated={lastUpdated}
        onRefresh={() => void loadEvents()}
        refreshing={status === 'loading'}
        primaryAction={
          can('create_event') ? (
            <Link to="/organizer/events/create" style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Create Event</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      <SummaryKpiGrid metrics={summaryMetrics} />

      <ModuleFilterBar
        fields={EVENT_FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => {
          setFilterVals({});
          setSearch('');
        }}
      />

      {status === 'error' && isUnauthorized ? (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Events"
          message={errorMessage}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadEvents()}
        />
      ) : (
        <section className="tw-card">
        {status === 'loading' ? (
          <LoadingSkeleton lines={5} />
        ) : (
          <DataTable
            viewId="organizer.events"
            cardColumns={2}
            columns={columns}
            rows={filteredEvents}
            rowKey={(ev) => ev.id}
            status={status === 'ready' ? (filteredEvents.length === 0 ? 'empty' : 'ready') : status}
            unavailableReason={errorMessage}
            errorMessage={errorMessage}
            onRetry={() => void loadEvents()}
            onRefresh={() => void loadEvents()}
            lastUpdated={lastUpdated}
            enableColumnChooser
            enablePagination
            initialPageSize={10}
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search event title, category, or venue..."
            onExport={filteredEvents.length > 0 ? handleExportCsv : undefined}
            emptyTitle="No events found"
            emptyDescription="No events match your current filters or organization yet."
            onRowClick={(ev) => navigate(`/organizer/events/${ev.id}`)}
            renderCard={(ev) => {
              const badge = resolveModuleStatus('event', ev.status);
              const pct =
                ev.totalCapacity && ev.totalCapacity > 0
                  ? `${Math.round(((ev.ticketsSold ?? 0) / ev.totalCapacity) * 100)}%`
                  : '—';
              return (
                <RecordCard
                  title={ev.name}
                  subtitle={`${ev.category} · ${ev.venueName}`}
                  badges={<StatusBadge tone={badge.tone} label={badge.label} />}
                  fields={[
                    { label: 'Schedule', value: `${ev.startDate} – ${ev.endDate}` },
                    { label: 'Zones', value: formatNumber(ev.zoneCount ?? 0), tabular: true },
                    { label: 'Sold / Capacity', value: `${formatNumber(ev.ticketsSold ?? 0)} / ${formatNumber(ev.totalCapacity ?? 0)}`, tabular: true },
                    { label: 'Sell-Through', value: pct, tabular: true },
                  ]}
                  onClick={() => navigate(`/organizer/events/${ev.id}`)}
                  actions={
                    <Button size="sm" variant="tertiary" onClick={() => navigate(`/organizer/events/${ev.id}`)}>
                      <Eye size={14} strokeWidth={1.5} aria-hidden="true" /> Open Event
                    </Button>
                  }
                />
              );
            }}
          />
        )}
        </section>
      )}
    </div>
  );
}
