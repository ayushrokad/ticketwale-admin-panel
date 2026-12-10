import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye, Pencil } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { SelectField, TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { deriveEventSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { EventRecord, EventZoneRecord, TicketCategoryRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber, formatScheduleWindow } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface EventsApiResponse {
  summary?: {
    total?: number | null;
    published?: number | null;
    draft?: number | null;
    upcoming?: number | null;
    ongoing?: number | null;
    completed?: number | null;
    cancelled?: number | null;
  };
  items: EventRecord[];
}

type EventDetailTab = 'overview' | 'zones' | 'categories' | 'bookings' | 'analytics' | 'financials' | 'checkins' | 'activity';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'status', label: 'Event status', type: 'select', options: ['Published', 'Draft', 'Upcoming', 'Ongoing', 'Completed', 'Cancelled'].map((s) => ({ value: s, label: s })) },
  { key: 'collectionModel', label: 'Collection model', type: 'select', options: [{ value: 'platform', label: 'Platform (Model A)' }, { value: 'organizer', label: 'Organizer (Model B)' }] },
  { key: 'inventoryStatus', label: 'Inventory status', type: 'select', options: [{ value: 'sold_out', label: 'Sold Out' }, { value: 'low', label: 'Low Inventory' }, { value: 'negative', label: 'Negative Anomaly' }] },
  { key: 'organizer', label: 'Organizer', type: 'text', placeholder: 'Organizer name' },
  { key: 'category', label: 'Category', type: 'text', placeholder: 'Music, Gaming, Comedy...' },
  { key: 'city', label: 'City', type: 'text', placeholder: 'City' },
  { key: 'startDate', label: 'Start date', type: 'date' },
  { key: 'endDate', label: 'End date', type: 'date' },
];

export function EventsPage() {
  const { eventId } = useParams<{ eventId?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();
  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('events', 'export');
  const canEdit = can('events', 'edit');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedEventRef, setSelectedEventRef] = useState<string | null>(eventId ?? null);
  const [detailTab, setDetailTab] = useState<EventDetailTab>('overview');
  const [zoneFilter, setZoneFilter] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editStatus, setEditStatus] = useState<EventRecord['status']>('Draft');
  const [formError, setFormError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);

  useEffect(() => {
    setSelectedEventRef(eventId ?? null);
  }, [eventId]);

  const res = useAsyncResource<EventsApiResponse>(
    '/api/super-admin/events',
    { ...filterVals, q: search },
    'Events directory service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((e) => ({
        id: e.eventRef,
        category: 'Events',
        title: e.title,
        identifier: e.eventRef,
        meta: `${e.organizerName} · ${e.city} · ${e.status}`,
        path: `/events/${e.eventRef}`,
      }))
    );
  }, [items, res.status]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((e) => {
      if (filterVals.status && e.status !== filterVals.status) return false;
      if (filterVals.collectionModel && e.collectionModel !== filterVals.collectionModel) return false;
      if (filterVals.inventoryStatus === 'sold_out' && e.available !== 0) return false;
      if (filterVals.inventoryStatus === 'negative' && e.available >= 0) return false;
      if (filterVals.organizer && !e.organizerName.toLowerCase().includes(filterVals.organizer.toLowerCase())) return false;
      if (filterVals.category && !e.category.toLowerCase().includes(filterVals.category.toLowerCase())) return false;
      if (filterVals.city && !e.city.toLowerCase().includes(filterVals.city.toLowerCase())) return false;
      if (q) {
        const hay = `${e.title} ${e.eventRef} ${e.organizerName} ${e.venue} ${e.category} ${e.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const selectedEvent = useMemo(
    () => items.find((e) => e.eventRef === selectedEventRef) ?? null,
    [items, selectedEventRef]
  );

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveEventSummary(items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const published = pick(s?.published, d?.published);
    const draft = pick(s?.draft, d?.draft);
    const upcoming = pick(s?.upcoming, d?.upcoming);
    const ongoing = pick(s?.ongoing, d?.ongoing);
    const completed = pick(s?.completed, d?.completed);
    const cancelled = pick(s?.cancelled, d?.cancelled);

    return [
      { id: 'total', label: 'Total Events', value: fmt(total), status: st(total) },
      { id: 'published', label: 'Published Events', value: fmt(published), status: st(published) },
      { id: 'draft', label: 'Draft Events', value: fmt(draft), status: st(draft) },
      { id: 'upcoming', label: 'Upcoming Events', value: fmt(upcoming), status: st(upcoming) },
      { id: 'ongoing', label: 'Ongoing Events', value: fmt(ongoing), status: st(ongoing) },
      { id: 'completed', label: 'Completed Events', value: fmt(completed), status: st(completed) },
      { id: 'cancelled', label: 'Cancelled Events', value: fmt(cancelled), status: st(cancelled) },
    ];
  }, [items, res.data, res.status]);

  const columns: TableColumn<EventRecord>[] = [
    {
      key: 'title',
      header: 'Event',
      minWidth: 230,
      sortValue: (r) => r.title,
      render: (r) => (
        <div>
          <div className="tw-cell-primary">{r.title}</div>
          <div className="tw-cell-meta">
            <span className="mono">{r.eventRef}</span>
            <span>·</span>
            <span>{r.category}</span>
          </div>
        </div>
      ),
    },
    {
      key: 'org',
      header: 'Organizer',
      minWidth: 165,
      sortValue: (r) => r.organizerName,
      render: (r) => <div className="tw-cell-nowrap" style={{ fontWeight: 500 }}>{r.organizerName}</div>,
    },
    {
      key: 'venue',
      header: 'Venue & Location',
      minWidth: 195,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{r.venue}</div>
          <div className="tw-cell-meta">{r.city}, {r.state}, {r.country}</div>
        </div>
      ),
    },
    {
      key: 'dates',
      header: 'Schedule',
      minWidth: 175,
      sortValue: (r) => r.startDate,
      render: (r) => {
        const sched = formatScheduleWindow(r.startDate, r.endDate);
        return (
          <div title={sched.fullTimestampTitle}>
            <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{sched.dateLabel}</div>
            <div className="tw-cell-meta tabular">{sched.rangeLabel}</div>
          </div>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (r) => <div className="tw-cell-nowrap"><StatusBadge tone={resolveStatusTone(r.status, 'event')} label={r.status} /></div>,
    },
    { key: 'cap', header: 'Capacity / Sold', align: 'right', sortValue: (r) => r.sold, render: (r) => <span className="tabular tw-cell-nowrap">{formatNumber(r.sold)} / {formatNumber(r.capacity)}</span> },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortValue: (r) => r.available,
      render: (r) =>
        r.available < 0 ? <StatusBadge tone="danger" label={`${r.available} Anomaly`} /> : <span className="tabular tw-cell-nowrap">{formatNumber(r.available)}</span>,
    },
    { key: 'sellthrough', header: 'Sell-Through', align: 'right', sortValue: (r) => r.sellThroughPct ?? -1, render: (r) => <span className="tabular tw-cell-nowrap">{r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—'}</span> },
    {
      key: 'gmv',
      header: 'GMV',
      align: 'right',
      sortValue: (r) => r.gmv ?? -1,
      render: (r) => <span className="tabular tw-cell-nowrap">{!canSeeMoney ? '••••' : r.gmv !== null ? formatCurrency(r.gmv, r.currency, true) : '—'}</span>,
    },
    {
      key: 'model',
      header: 'Collection Model',
      minWidth: 135,
      render: (r) => (
        <div className="tw-cell-nowrap">
          <StatusBadge tone={resolveStatusTone(r.collectionModel, 'collectionModel')} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} />
          <div className="tw-cell-meta">{r.configSource === 'event_override' ? 'Event override' : 'Inherited'}</div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <div className="tw-cell-nowrap">
          <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); navigate(`/events/${r.eventRef}`); }}>
            <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
            <span>View</span>
          </Button>
        </div>
      ),
    },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-events.csv',
      ['Event', 'Ref', 'Organizer', 'City', 'Start Date', 'Status', 'Capacity', 'Sold', 'Available', 'GMV', 'Collection Model'],
      filteredItems.map((e) => [
        e.title,
        e.eventRef,
        e.organizerName,
        e.city,
        e.startDate,
        e.status,
        e.capacity,
        e.sold,
        e.available,
        canSeeMoney ? e.gmv : 'Restricted',
        e.collectionModel,
      ])
    );
    pushToast({ tone: 'success', title: 'Events report exported', description: `${filteredItems.length} events saved to CSV.` });
  }

  function validateEventEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedEvent) return;
    if (!editTitle.trim()) {
      setFormError('Event title cannot be empty.');
      return;
    }
    if (editStatus === 'Published' && (selectedEvent.zonesCount ?? selectedEvent.zones?.length ?? 0) === 0) {
      setFormError('Product lifecycle rule: An event cannot be published until at least one ticket zone exists.');
      return;
    }
    setFormError('');
    setConfirmOpen(true);
  }

  async function confirmEventUpdate() {
    setConfirmOpen(false);
    if (!selectedEvent) return;
    const outcome = await mutateApiResource(
      `/api/super-admin/events/${selectedEvent.eventRef}`,
      'PATCH',
      { title: editTitle, status: editStatus },
      'Saving event updates requires a connected backend service.'
    );
    if (outcome.status === 'ready') {
      pushToast({ tone: 'success', title: 'Event updated', description: editTitle });
      setEditOpen(false);
      void res.reload();
    } else {
      pushToast({ tone: 'warning', title: 'Update not submitted', description: outcome.status === 'unavailable' ? outcome.reason : outcome.message });
    }
  }

  if (selectedEventRef) {
    const tabs: SubNavTabItem<EventDetailTab>[] = [
      { id: 'overview', label: 'Overview' },
      { id: 'zones', label: 'Zones & Inventory' },
      { id: 'categories', label: 'Ticket Categories' },
      { id: 'bookings', label: 'Bookings' },
      { id: 'analytics', label: 'Sales Analytics' },
      { id: 'financials', label: 'Financial Overview' },
      { id: 'checkins', label: 'Gate & Check-ins' },
      { id: 'activity', label: 'Activity' },
    ];

    const zones: EventZoneRecord[] = (selectedEvent?.zones ?? []).filter((z) =>
      zoneFilter ? z.zoneName.toLowerCase().includes(zoneFilter.toLowerCase()) : true
    );
    const categories: TicketCategoryRecord[] = selectedEvent?.categories ?? [];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Events', to: '/events' },
            { label: selectedEvent?.title ?? selectedEventRef },
          ]}
          title={selectedEvent?.title ?? `Event ${selectedEventRef}`}
          subtitle={
            selectedEvent
              ? `${selectedEvent.eventRef} · ${selectedEvent.organizerName} · ${selectedEvent.venue}, ${selectedEvent.city}`
              : 'Event overview, zones, ticket categories, sales analytics, financials, and check-ins.'
          }
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/events')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Events</span>
            </Button>
          }
          primaryAction={
            canEdit && selectedEvent ? (
              <Button
                variant="primary"
                disabled={Boolean(selectedEvent.hasBookingsStarted)}
                onClick={() => {
                  setEditTitle(selectedEvent.title);
                  setEditStatus(selectedEvent.status);
                  setFormError('');
                  setEditOpen(true);
                }}
              >
                <Pencil size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>{selectedEvent.hasBookingsStarted ? 'Editing Locked' : 'Edit Permitted Details'}</span>
              </Button>
            ) : undefined
          }
        />

        <SubNavTabs tabs={tabs} activeTab={detailTab} onChange={setDetailTab} ariaLabel="Event workspace tabs" />

        {!selectedEvent ? (
          <section className="tw-card">
            <h2 className="type-headline">Event Details</h2>
            <p className="type-callout">Connect the Ticketwale event service to load live zone inventory and event telemetry for {selectedEventRef}.</p>
          </section>
        ) : (
          <>
            {detailTab === 'overview' && (
              <div className="grid-split-2">
                <section className="tw-card">
                  <h2 className="type-headline">Overview &amp; Venue</h2>
                  <div className="position-grid-2">
                    <div className="mini-stat"><span className="type-footnote">Organizer</span><strong>{selectedEvent.organizerName}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Status</span><StatusBadge tone={resolveStatusTone(selectedEvent.status, 'event')} label={selectedEvent.status} /></div>
                    <div className="mini-stat"><span className="type-footnote">Venue</span><strong>{selectedEvent.venue}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Address</span><strong>{selectedEvent.address ?? `${selectedEvent.city}, ${selectedEvent.state}`}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Start / End</span><strong>{selectedEvent.startDate} → {selectedEvent.endDate}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Booking Lock</span><strong>{selectedEvent.hasBookingsStarted ? 'Locked (Bookings active)' : 'Editable before bookings'}</strong></div>
                  </div>
                </section>
                <section className="tw-card">
                  <h2 className="type-headline">Publication &amp; Capacity</h2>
                  <div className="position-grid-2">
                    <div className="mini-stat"><span className="type-footnote">Publication</span><StatusBadge tone={resolveStatusTone(selectedEvent.status === 'Draft' ? 'Draft' : 'Published', 'event')} label={selectedEvent.status === 'Draft' ? 'Draft' : 'Published'} /></div>
                    <div className="mini-stat"><span className="type-footnote">Capacity</span><strong className="tabular">{formatNumber(selectedEvent.capacity)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Sold</span><strong className="tabular">{formatNumber(selectedEvent.sold)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Available</span><strong className="tabular">{selectedEvent.available < 0 ? `${selectedEvent.available} (Anomaly)` : formatNumber(selectedEvent.available)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Zones Defined</span><strong className="tabular">{formatNumber(selectedEvent.zonesCount ?? zones.length)}</strong></div>
                  </div>
                </section>
              </div>
            )}

            {detailTab === 'zones' && (
              <section className="tw-card">
                <DataTable
                  viewId="events.detail.zones"
                  cardColumns={2}
                  columns={[
                    { key: 'zone', header: 'Zone', render: (z) => <strong>{z.zoneName}</strong> },
                    { key: 'cap', header: 'Capacity', align: 'right', render: (z) => formatNumber(z.capacity) },
                    { key: 'sold', header: 'Sold', align: 'right', render: (z) => formatNumber(z.sold) },
                    { key: 'res', header: 'Reserved', align: 'right', render: (z) => formatNumber(z.reserved) },
                    { key: 'avail', header: 'Available', align: 'right', render: (z) => (z.available < 0 ? <StatusBadge tone="danger" label={`${z.available} Anomaly`} /> : formatNumber(z.available)) },
                    { key: 'free', header: 'Free', align: 'right', render: (z) => formatNumber(z.free) },
                    { key: 'st', header: 'Status', render: (z) => <StatusBadge tone={resolveStatusTone(z.available < 0 ? 'Anomaly' : z.status, 'ticket')} label={z.status} /> },
                  ]}
                  rows={zones}
                  rowKey={(z) => z.zoneId}
                  searchQuery={zoneFilter}
                  onSearchChange={setZoneFilter}
                  searchPlaceholder="Filter zones..."
                  emptyTitle="No zone inventory records"
                  emptyDescription="Zones must exist before publishing the event."
                  renderCard={(z) => (
                    <RecordCard
                      title={z.zoneName}
                      subtitle={z.description}
                      badges={<StatusBadge tone={resolveStatusTone(z.available < 0 ? 'Anomaly' : z.status, 'ticket')} label={z.status} />}
                      fields={[
                        { label: 'Capacity', value: formatNumber(z.capacity), tabular: true },
                        { label: 'Sold', value: formatNumber(z.sold), tabular: true },
                        { label: 'Reserved', value: formatNumber(z.reserved), tabular: true },
                        { label: 'Available', value: z.available < 0 ? <StatusBadge tone="danger" label={`${z.available} Anomaly`} /> : formatNumber(z.available), tabular: true },
                        { label: 'Complimentary (Free)', value: formatNumber(z.free), tabular: true },
                      ]}
                      footerMeta={z.zoneId}
                    />
                  )}
                />
              </section>
            )}

            {detailTab === 'categories' && (
              <section className="tw-card">
                <DataTable
                  viewId="events.detail.categories"
                  cardColumns={2}
                  columns={[
                    { key: 'name', header: 'Ticket Category', render: (c) => <strong>{c.categoryName}</strong> },
                    { key: 'zone', header: 'Zone', render: (c) => c.zoneName },
                    { key: 'price', header: 'Price', align: 'right', render: (c) => formatCurrency(c.price, c.currency) },
                    { key: 'cap', header: 'Cap / Sold / Avail', align: 'right', render: (c) => `${c.capacity} / ${c.sold} / ${c.available}` },
                    { key: 'win', header: 'Sale Window', render: (c) => `${c.bookingWindowStart} → ${c.bookingWindowEnd}` },
                    { key: 'st', header: 'Status', render: (c) => <StatusBadge tone={resolveStatusTone(c.status, 'ticket')} label={c.status} /> },
                  ]}
                  rows={categories}
                  rowKey={(c) => c.categoryId}
                  emptyTitle="No ticket categories defined"
                  emptyDescription="Paid or complimentary categories appear here when configured."
                  renderCard={(c) => (
                    <RecordCard
                      title={c.categoryName}
                      subtitle={`${c.zoneName} · ${c.description}`}
                      badges={<StatusBadge tone={resolveStatusTone(c.status, 'ticket')} label={c.status} />}
                      fields={[
                        { label: 'Price', value: formatCurrency(c.price, c.currency), tabular: true },
                        { label: 'Cap / Sold / Avail', value: `${formatNumber(c.capacity)} / ${formatNumber(c.sold)} / ${formatNumber(c.available)}`, tabular: true },
                        { label: 'Sale Window', value: `${c.bookingWindowStart} → ${c.bookingWindowEnd}`, fullWidth: true },
                      ]}
                      footerMeta={c.categoryId}
                    />
                  )}
                />
              </section>
            )}

            {detailTab === 'analytics' && (
              <ChartCard
                title="Ticket Sales Analytics"
                summary="Category performance, sell-through, and sales trend."
                status="empty"
                emptyReason="No time-series ticket sales records exist for this event."
                chartView={null}
                tableView={null}
              />
            )}

            {detailTab === 'financials' && (
              <section className="tw-card">
                <h2 className="type-headline">Event Hybrid Financials</h2>
                <div className="metric-strip-grid">
                  <div className="mini-stat"><span className="type-footnote">Collection Model</span><strong>{selectedEvent.collectionModel === 'platform' ? 'Platform (Model A)' : 'Organizer (Model B)'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">GMV</span><strong className="tabular">{canSeeMoney && selectedEvent.gmv !== null ? formatCurrency(selectedEvent.gmv, selectedEvent.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Platform Revenue</span><strong>—</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Organizer Payable</span><strong>—</strong></div>
                </div>
              </section>
            )}

            {detailTab === 'bookings' && (
              <section className="tw-card">
                <DataTable
                  viewId="events.detail.bookings"
                  cardColumns={2}
                  columns={[
                    { key: 'ref', header: 'Booking Ref', render: (r: { id: string }) => r.id },
                    { key: 'cust', header: 'Customer', render: () => '—' },
                    { key: 'qty', header: 'Qty', align: 'right', render: () => '—' },
                    { key: 'amt', header: 'Amount', align: 'right', render: () => '—' },
                    { key: 'st', header: 'Status', render: () => '—' },
                  ]}
                  rows={[]}
                  rowKey={(r: { id: string }) => r.id}
                  emptyTitle="No bookings found for this event"
                  emptyDescription="Bookings will appear once booking orders are confirmed."
                  renderCard={(r: { id: string }) => (
                    <RecordCard title={r.id} fields={[{ label: 'Status', value: '—' }]} />
                  )}
                />
              </section>
            )}

            {detailTab === 'checkins' && (
              <section className="tw-card">
                <h2 className="type-headline">Gate &amp; Check-ins</h2>
                <div className="metric-strip-grid">
                  <div className="mini-stat"><span className="type-footnote">Eligible Tickets</span><strong>—</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Successful Check-ins</span><strong>—</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Check-in Rate</span><strong>—</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Remaining Attendees</span><strong>—</strong></div>
                </div>
              </section>
            )}

            {detailTab === 'activity' && (
              <section className="tw-card">
                <h2 className="type-headline">Event Timeline</h2>
                <Timeline entries={[]} />
              </section>
            )}
          </>
        )}

        <DetailDrawer open={editOpen} title="Edit Permitted Event Details" onClose={() => setEditOpen(false)}>
          <form onSubmit={validateEventEdit} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <FormField id="ev-title" label="Event Name" required error={formError || undefined}>
              <TextField id="ev-title" value={editTitle} onChange={setEditTitle} error={Boolean(formError)} />
            </FormField>
            <FormField id="ev-status" label="Lifecycle Status" hint="Publishing requires at least 1 configured zone.">
              <SelectField<EventRecord['status']>
                id="ev-status"
                value={editStatus}
                searchable={false}
                onChange={setEditStatus}
                options={[
                  { value: 'Draft', label: 'Draft' },
                  { value: 'Published', label: 'Published' },
                  { value: 'Upcoming', label: 'Upcoming' },
                  { value: 'Ongoing', label: 'Ongoing' },
                  { value: 'Completed', label: 'Completed' },
                  { value: 'Cancelled', label: 'Cancelled' },
                ]}
              />
            </FormField>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="tertiary" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Review Change</Button>
            </div>
          </form>
        </DetailDrawer>

        <ConfirmDialog
          open={confirmOpen}
          title="Confirm Event Status Update"
          description="Confirm updating the event metadata or publication state."
          confirmLabel="Apply Update"
          onConfirm={() => void confirmEventUpdate()}
          onCancel={() => setConfirmOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Business' }, { label: 'Events' }]}
        title="Events"
        subtitle="Monitor every Ticketwale event, zone capacity, inventory anomalies, and hybrid collection settings."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Events</span>
            </Button>
          ) : undefined
        }
      />

      <SummaryKpiGrid metrics={kpis} />

      <ModuleFilterBar
        fields={FILTER_FIELDS}
        values={filterVals}
        onChange={(k, v) => setFilterVals((prev) => ({ ...prev, [k]: v }))}
        onReset={() => setFilterVals({})}
      />

      <section className="tw-card">
        <DataTable
          viewId="events.list"
          cardColumns={2}
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.eventRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          onRefresh={() => void res.reload()}
          lastUpdated={res.lastUpdated}
          emptyTitle="No events found"
          emptyDescription="No events match the active search or filters."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search event name, reference, organizer, venue, category, or city..."
          enableColumnChooser
          enablePagination
          onExport={canExport ? handleExport : undefined}
          onRowClick={(r) => navigate(`/events/${r.eventRef}`)}
          renderCard={(r) => {
            const sched = formatScheduleWindow(r.startDate, r.endDate);
            return (
              <RecordCard
                title={r.title}
                subtitle={`${r.eventRef} · ${r.category} · ${r.organizerName}`}
                badges={
                  <>
                    <StatusBadge tone={resolveStatusTone(r.status, 'event')} label={r.status} />
                    <StatusBadge
                      tone={resolveStatusTone(r.collectionModel, 'collectionModel')}
                      label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
                    />
                  </>
                }
                fields={[
                  { label: 'Venue & Location', value: `${r.venue}, ${r.city}, ${r.state}` },
                  { label: 'Schedule', value: `${sched.dateLabel} · ${sched.rangeLabel}` },
                  { label: 'Sold / Capacity', value: `${formatNumber(r.sold)} / ${formatNumber(r.capacity)}`, tabular: true },
                  {
                    label: 'Available',
                    value: r.available < 0 ? <StatusBadge tone="danger" label={`${r.available} Anomaly`} /> : formatNumber(r.available),
                    tabular: true,
                  },
                  { label: 'Sell-Through', value: r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—', tabular: true },
                  { label: 'GMV', value: !canSeeMoney ? '••••' : r.gmv !== null ? formatCurrency(r.gmv, r.currency, true) : '—', tabular: true },
                ]}
                footerMeta={r.configSource === 'event_override' ? 'Event model override' : 'Inherited model'}
                onClick={() => navigate(`/events/${r.eventRef}`)}
                actions={
                  <Button size="sm" variant="tertiary" onClick={() => navigate(`/events/${r.eventRef}`)}>
                    <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>View</span>
                  </Button>
                }
              />
            );
          }}
        />
      </section>
    </div>
  );
}
