import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline, type TimelineEntry } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { deriveBookingSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { CurrencyCode } from '../types/dashboard';
import type { BookingOrderRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface BookingsApiResponse {
  summary?: {
    total?: number | null;
    confirmed?: number | null;
    pending?: number | null;
    failed?: number | null;
    cancelled?: number | null;
    refunded?: number | null;
    partiallyRefunded?: number | null;
    qualifyingValue?: number | null;
  };
  items: BookingOrderRecord[];
}

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'bookingStatus', label: 'Booking status', type: 'select', options: ['Confirmed', 'Pending', 'Failed', 'Cancelled', 'Refunded', 'Partially Refunded'].map((s) => ({ value: s, label: s })) },
  { key: 'paymentStatus', label: 'Payment status', type: 'select', options: ['Verified Paid', 'Pending Verification', 'Failed', 'Refunded'].map((s) => ({ value: s, label: s })) },
  { key: 'collectionModel', label: 'Collection model', type: 'select', options: [{ value: 'platform', label: 'Platform (Model A)' }, { value: 'organizer', label: 'Organizer (Model B)' }] },
  { key: 'provider', label: 'Payment provider', type: 'text', placeholder: 'Razorpay, Stripe...' },
  { key: 'currency', label: 'Currency', type: 'select', options: [{ value: 'INR', label: 'INR (₹)' }, { value: 'USD', label: 'USD ($)' }, { value: 'AED', label: 'AED (د.إ)' }] },
  { key: 'dateFrom', label: 'Booking date from', type: 'date' },
];

export function BookingsOrdersPage() {
  const { bookingRef } = useParams<{ bookingRef?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('orders', 'export');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedRef, setSelectedRef] = useState<string | null>(bookingRef ?? null);

  useEffect(() => {
    setSelectedRef(bookingRef ?? null);
  }, [bookingRef]);

  const res = useAsyncResource<BookingsApiResponse>(
    '/api/super-admin/bookings',
    { ...filterVals, q: search },
    'Booking and payment verification service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((b) => ({
        id: b.bookingRef,
        category: 'Bookings',
        title: `${b.customerName} · ${b.eventTitle}`,
        identifier: b.bookingRef,
        meta: `${b.bookingStatus} · ${b.paymentStatus}`,
        path: `/bookings/${b.bookingRef}`,
      }))
    );
  }, [items, res.status]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((b) => {
      if (filterVals.bookingStatus && b.bookingStatus !== filterVals.bookingStatus) return false;
      if (filterVals.paymentStatus && b.paymentStatus !== filterVals.paymentStatus) return false;
      if (filterVals.collectionModel && b.collectionModel !== filterVals.collectionModel) return false;
      if (filterVals.currency && b.currency !== filterVals.currency) return false;
      if (filterVals.provider && !b.paymentProvider.toLowerCase().includes(filterVals.provider.toLowerCase())) return false;
      if (q) {
        const hay = `${b.bookingRef} ${b.customerName} ${b.eventTitle} ${b.organizerName} ${b.providerTxnRefMasked ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const selectedBooking = useMemo(
    () => items.find((b) => b.bookingRef === selectedRef) ?? null,
    [items, selectedRef]
  );

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const curr = (filterVals.currency as CurrencyCode | undefined) || undefined;
    const d = isOk ? deriveBookingSummary(items, curr) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const confirmed = pick(s?.confirmed, d?.confirmed);
    const pending = pick(s?.pending, d?.pending);
    const failed = pick(s?.failed, d?.failed);
    const cancelled = pick(s?.cancelled, d?.cancelled);
    const refunded = pick(s?.refunded, d?.refunded);
    const partRef = pick(s?.partiallyRefunded, d?.partiallyRefunded);
    const qualVal = pick(s?.qualifyingValue, d?.qualifyingValue);

    return [
      { id: 'total', label: 'Total Bookings', value: fmt(total), status: st(total) },
      { id: 'confirmed', label: 'Confirmed', value: fmt(confirmed), status: st(confirmed) },
      { id: 'pending', label: 'Pending Verification', value: fmt(pending), status: st(pending) },
      { id: 'failed', label: 'Failed', value: fmt(failed), status: st(failed) },
      { id: 'cancelled', label: 'Cancelled', value: fmt(cancelled), status: st(cancelled) },
      { id: 'refunded', label: 'Refunded', value: fmt(refunded), status: st(refunded) },
      { id: 'part_ref', label: 'Partially Refunded', value: fmt(partRef), status: st(partRef) },
      {
        id: 'val',
        label: 'Qualifying Value',
        value: !canSeeMoney ? null : qualVal !== undefined && qualVal !== null ? formatCurrency(qualVal, curr ?? 'INR', true) : null,
        sublabel: d?.mixedCurrencies ? 'Filter to single currency' : undefined,
        status: !canSeeMoney ? 'restricted' : st(qualVal),
      },
    ];
  }, [canSeeMoney, filterVals.currency, items, res.data, res.status]);

  const columns: TableColumn<BookingOrderRecord>[] = [
    { key: 'ref', header: 'Booking Ref', sortValue: (r) => r.bookingRef, render: (r) => <span className="mono">{r.bookingRef}</span> },
    {
      key: 'cust',
      header: 'Customer',
      render: (r) => (
        <div>
          <strong>{r.customerName}</strong>
          <div className="type-footnote">{r.customerContactMasked}</div>
        </div>
      ),
    },
    { key: 'evt', header: 'Event / Organizer', render: (r) => <div><div>{r.eventTitle}</div><div className="type-footnote">{r.organizerName}</div></div> },
    { key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.ticketQuantity, render: (r) => formatNumber(r.ticketQuantity) },
    { key: 'amt', header: 'Gross Amount', align: 'right', sortValue: (r) => r.grossAmount, render: (r) => (canSeeMoney ? formatCurrency(r.grossAmount, r.currency) : '••••') },
    { key: 'model', header: 'Collection Model', render: (r) => <StatusBadge tone={r.collectionModel === 'platform' ? 'info' : 'neutral'} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} /> },
    { key: 'provider', header: 'Provider', defaultHidden: true, render: (r) => r.paymentProvider },
    {
      key: 'payStatus',
      header: 'Payment Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.paymentStatus)} label={r.paymentStatus} />,
    },
    { key: 'bkStatus', header: 'Booking Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.bookingStatus)} label={r.bookingStatus} /> },
    { key: 'date', header: 'Booking Date', sortValue: (r) => r.bookingDate, render: (r) => r.bookingDate },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); navigate(`/bookings/${r.bookingRef}`); }}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Details</span>
        </Button>
      ),
    },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-bookings.csv',
      ['Booking Ref', 'Customer (Masked)', 'Event', 'Organizer', 'Qty', 'Gross Amount', 'Currency', 'Collection Model', 'Payment Status', 'Booking Status', 'Date'],
      filteredItems.map((b) => [
        b.bookingRef,
        b.customerContactMasked,
        b.eventTitle,
        b.organizerName,
        b.ticketQuantity,
        canSeeMoney ? b.grossAmount : 'Restricted',
        b.currency,
        b.collectionModel,
        b.paymentStatus,
        b.bookingStatus,
        b.bookingDate,
      ])
    );
    pushToast({ tone: 'success', title: 'Bookings exported', description: `${filteredItems.length} records exported.` });
  }

  if (selectedRef) {
    const timeline: TimelineEntry[] = selectedBooking
      ? [
          { id: 't1', title: 'Payment Initiated', timestamp: selectedBooking.bookingDate, tone: 'neutral', statusLabel: 'Recorded' },
          { id: 't2', title: 'Authoritative Backend Verification', timestamp: selectedBooking.bookingDate, tone: selectedBooking.paymentStatus === 'Verified Paid' ? 'success' : 'warning', statusLabel: selectedBooking.paymentStatus },
        ]
      : [];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Bookings & Orders', to: '/bookings' },
            { label: selectedRef },
          ]}
          title={`Booking ${selectedRef}`}
          subtitle="Price breakdown, backend payment verification timeline, collection model configuration, refunds, and gate entry state."
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/bookings')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Bookings</span>
            </Button>
          }
        />

        {!selectedBooking ? (
          <section className="tw-card">
            <h2 className="type-headline">Booking Detail</h2>
            <p className="type-callout">Connect the bookings service to inspect detailed order breakdown and payment verification timeline for {selectedRef}.</p>
          </section>
        ) : (
          <>
            <div className="grid-split-2">
              <section className="tw-card">
                <h2 className="type-headline">Booking Summary</h2>
                <div className="position-grid-2">
                  <div className="mini-stat"><span className="type-footnote">Reference</span><strong className="mono">{selectedBooking.bookingRef}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Event</span><strong>{selectedBooking.eventTitle}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Organizer</span><strong>{selectedBooking.organizerName}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Quantity</span><strong className="tabular">{selectedBooking.ticketQuantity}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Payment Status</span><StatusBadge tone={resolveStatusTone(selectedBooking.paymentStatus)} label={selectedBooking.paymentStatus} /></div>
                  <div className="mini-stat"><span className="type-footnote">Booking Status</span><StatusBadge tone={resolveStatusTone(selectedBooking.bookingStatus)} label={selectedBooking.bookingStatus} /></div>
                </div>
              </section>

              <section className="tw-card">
                <h2 className="type-headline">Price Breakdown &amp; Collection</h2>
                <div className="position-grid-2">
                  <div className="mini-stat"><span className="type-footnote">Base Value</span><strong className="tabular">{canSeeMoney && selectedBooking.baseValue !== undefined && selectedBooking.baseValue !== null ? formatCurrency(selectedBooking.baseValue, selectedBooking.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Discount</span><strong className="tabular">{canSeeMoney && selectedBooking.discount !== undefined && selectedBooking.discount !== null ? formatCurrency(selectedBooking.discount, selectedBooking.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Fees / Tax</span><strong className="tabular">{canSeeMoney && selectedBooking.tax !== undefined && selectedBooking.tax !== null ? formatCurrency(selectedBooking.tax, selectedBooking.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Qualifying Value</span><strong className="tabular">{canSeeMoney && selectedBooking.qualifyingValue !== undefined && selectedBooking.qualifyingValue !== null ? formatCurrency(selectedBooking.qualifyingValue, selectedBooking.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Collection Model</span><strong>{selectedBooking.collectionModel === 'platform' ? 'Platform (Model A)' : 'Organizer (Model B)'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Provider Ref</span><strong className="mono">{selectedBooking.providerTxnRefMasked ?? '—'}</strong></div>
                </div>
              </section>
            </div>

            <div className="grid-split-2">
              <section className="tw-card">
                <h2 className="type-headline">Payment Verification Timeline</h2>
                <Timeline entries={timeline} />
              </section>
              <section className="tw-card">
                <h2 className="type-headline">Refund &amp; Entry Details</h2>
                <div className="position-grid-2">
                  <div className="mini-stat"><span className="type-footnote">Refund Ref</span><strong className="mono">{selectedBooking.refundRef ?? '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Entry Validation</span><strong>{selectedBooking.entryStatus ?? '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Gate</span><strong>{selectedBooking.entryGate ?? '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Entry Time</span><strong>{selectedBooking.entryTimestamp ?? '—'}</strong></div>
                </div>
              </section>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Business' }, { label: 'Bookings & Orders' }]}
        title="Bookings & Orders"
        subtitle="Central booking directory, backend payment verification status, hybrid collection tracking, and order investigation."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Bookings</span>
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
          viewId="bookings.list"
          cardColumns={2}
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.bookingRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          onRefresh={() => void res.reload()}
          lastUpdated={res.lastUpdated}
          emptyTitle="No bookings found"
          emptyDescription="No bookings match the active search or filters."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search booking reference, customer, event, organizer, or TXN ref..."
          enableColumnChooser
          enablePagination
          onExport={canExport ? handleExport : undefined}
          onRowClick={(r) => navigate(`/bookings/${r.bookingRef}`)}
          renderCard={(r) => (
            <RecordCard
              title={r.bookingRef}
              subtitle={`${r.eventTitle} · ${r.organizerName}`}
              badges={
                <>
                  <StatusBadge tone={resolveStatusTone(r.paymentStatus)} label={r.paymentStatus} />
                  <StatusBadge tone={resolveStatusTone(r.bookingStatus)} label={r.bookingStatus} />
                </>
              }
              fields={[
                { label: 'Customer', value: `${r.customerName} (${r.customerContactMasked})` },
                { label: 'Collection Model', value: <StatusBadge tone={r.collectionModel === 'platform' ? 'info' : 'neutral'} label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'} /> },
                { label: 'Ticket Qty', value: formatNumber(r.ticketQuantity), tabular: true },
                { label: 'Gross Amount', value: canSeeMoney ? formatCurrency(r.grossAmount, r.currency) : '••••', tabular: true },
                { label: 'Provider', value: r.paymentProvider },
                { label: 'Booking Date', value: r.bookingDate.slice(0, 10), tabular: true },
              ]}
              onClick={() => navigate(`/bookings/${r.bookingRef}`)}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => navigate(`/bookings/${r.bookingRef}`)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Details</span>
                </Button>
              }
            />
          )}
        />
      </section>
    </div>
  );
}
