import { useEffect, useMemo, useState } from 'react';
import { Download, Eye, QrCode } from 'lucide-react';
import { useAuth } from '../auth/AuthContext';
import { RankedComparisonBars } from '../charts/RankedComparisonBars';
import { Button } from '../components/ui/Button';
import { ChartCard } from '../components/ui/ChartCard';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { useToast } from '../components/ui/Toast';
import { deriveTicketsInventorySummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type {
  ComplimentaryAllocationRecord,
  IssuedTicketRecord,
} from '../types/entities';
import type { CurrencyCode } from '../types/dashboard';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface TicketsInventoryResponse {
  summary?: {
    capacity?: number | null;
    sold?: number | null;
    issued?: number | null;
    available?: number | null;
    reserved?: number | null;
    complimentary?: number | null;
    cancelled?: number | null;
    refunded?: number | null;
    utilizationPct?: number | null;
    sellThroughPct?: number | null;
    soldOutEventsCount?: number | null;
    lowInventoryEventsCount?: number | null;
  };
  eventSummaries?: Array<{
    eventRef: string;
    eventTitle: string;
    capacity: number;
    sold: number;
    available: number;
    free: number;
  }>;
  inventoryRows: Array<{
    id: string;
    eventTitle: string;
    organizerName: string;
    zoneName: string;
    categoryName: string;
    capacity: number;
    sold: number;
    reserved: number;
    available: number;
    free: number;
    sellThroughPct: number | null;
    status: string;
  }>;
  tickets: IssuedTicketRecord[];
  complimentaryAllocations: ComplimentaryAllocationRecord[];
  alerts: Array<{ id: string; severity: 'critical' | 'warning'; title: string; eventTitle: string; detail: string }>;
}

type TicketsTab = 'inventory' | 'tickets' | 'complimentary' | 'alerts';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'organization', label: 'Organization', type: 'text', placeholder: 'Organizer name' },
  { key: 'event', label: 'Event', type: 'text', placeholder: 'Event title' },
  { key: 'zone', label: 'Zone', type: 'text', placeholder: 'Zone name' },
  { key: 'ticketStatus', label: 'Ticket status', type: 'select', options: ['Valid', 'Cancelled', 'Refunded', 'Transferred'].map((s) => ({ value: s, label: s })) },
  { key: 'checkInStatus', label: 'Check-in status', type: 'select', options: ['Checked In', 'Not Checked In', 'Invalidated'].map((s) => ({ value: s, label: s })) },
  { key: 'currency', label: 'Currency', type: 'select', options: [{ value: 'INR', label: 'INR' }, { value: 'USD', label: 'USD' }] as Array<{ value: CurrencyCode; label: string }> },
];

export function TicketsInventoryPage() {
  const { can } = useAuth();
  const { pushToast } = useToast();
  const canExport = can('tickets', 'export');

  const [tab, setTab] = useState<TicketsTab>('inventory');
  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedTicket, setSelectedTicket] = useState<IssuedTicketRecord | null>(null);
  const [selectedInventory, setSelectedInventory] = useState<TicketsInventoryResponse['inventoryRows'][number] | null>(null);

  const res = useAsyncResource<TicketsInventoryResponse>(
    '/api/super-admin/tickets',
    { ...filterVals, q: search },
    'Ticket issuance and inventory source is not connected.',
    { inventoryRows: [], tickets: [], complimentaryAllocations: [], alerts: [] }
  );

  useEffect(() => {
    const tickets = res.data?.tickets ?? [];
    if (res.status !== 'ready' || tickets.length === 0) return;
    registerSearchableRecords(
      tickets.map((t) => ({
        id: t.ticketRef,
        category: 'Tickets',
        title: `${t.eventTitle} · ${t.zoneName}`,
        identifier: t.ticketRef,
        meta: `${t.bookingRef} · ${t.ticketStatus}`,
        path: '/tickets',
      }))
    );
  }, [res.data?.tickets, res.status]);

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk
      ? deriveTicketsInventorySummary({
          inventoryRows: res.data?.inventoryRows ?? [],
          tickets: res.data?.tickets ?? [],
          complimentaryAllocations: res.data?.complimentaryAllocations ?? [],
        })
      : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const cap = pick(s?.capacity, d?.capacity);
    const sold = pick(s?.sold, d?.sold);
    const issued = pick(s?.issued, d?.issued);
    const avail = pick(s?.available, d?.available);
    const reserved = pick(s?.reserved, d?.reserved);
    const comp = pick(s?.complimentary, d?.complimentary);
    const canc = pick(s?.cancelled, d?.cancelled);
    const ref = pick(s?.refunded, d?.refunded);

    return [
      { id: 'cap', label: 'Total Capacity', value: fmt(cap), status: st(cap) },
      { id: 'sold', label: 'Tickets Sold', value: fmt(sold), status: st(sold) },
      { id: 'issued', label: 'Tickets Issued', value: fmt(issued), status: st(issued) },
      { id: 'avail', label: 'Available Tickets', value: fmt(avail), status: st(avail) },
      { id: 'res', label: 'Reserved / Hold', value: fmt(reserved), status: st(reserved) },
      { id: 'comp', label: 'Complimentary', value: fmt(comp), status: st(comp) },
      { id: 'canc', label: 'Cancelled Tickets', value: fmt(canc), status: st(canc) },
      { id: 'ref', label: 'Refunded Tickets', value: fmt(ref), status: st(ref) },
    ];
  }, [res.data, res.status]);

  const inventoryColumns: TableColumn<TicketsInventoryResponse['inventoryRows'][number]>[] = [
    { key: 'evt', header: 'Event / Organizer', render: (r) => <div><strong>{r.eventTitle}</strong><div className="type-footnote">{r.organizerName}</div></div> },
    { key: 'zone', header: 'Zone', render: (r) => r.zoneName },
    { key: 'cat', header: 'Category', render: (r) => r.categoryName },
    { key: 'cap', header: 'Capacity', align: 'right', sortValue: (r) => r.capacity, render: (r) => formatNumber(r.capacity) },
    { key: 'sold', header: 'Sold', align: 'right', sortValue: (r) => r.sold, render: (r) => formatNumber(r.sold) },
    { key: 'res', header: 'Reserved', align: 'right', render: (r) => formatNumber(r.reserved) },
    {
      key: 'avail',
      header: 'Available',
      align: 'right',
      sortValue: (r) => r.available,
      render: (r) => (r.available < 0 ? <StatusBadge tone="danger" label={`${r.available} Anomaly`} /> : formatNumber(r.available)),
    },
    { key: 'free', header: 'Free', align: 'right', render: (r) => formatNumber(r.free) },
    { key: 'st', header: 'Sell-Through', align: 'right', render: (r) => (r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—') },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.available < 0 ? 'Anomaly' : r.status, 'ticket')} label={r.status} /> },
  ];

  const ticketColumns: TableColumn<IssuedTicketRecord>[] = [
    { key: 'tref', header: 'Ticket Ref', render: (r) => <span className="mono">{r.ticketRef}</span> },
    { key: 'bref', header: 'Booking Ref', render: (r) => <span className="mono">{r.bookingRef}</span> },
    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
    { key: 'evt', header: 'Event', render: (r) => r.eventTitle },
    { key: 'zn', header: 'Zone / Category', render: (r) => `${r.zoneName} · ${r.ticketCategory}` },
    { key: 'price', header: 'Price', align: 'right', render: (r) => formatCurrency(r.price, r.currency) },
    { key: 'dt', header: 'Issued Date', render: (r) => r.issuedDate },
    { key: 'st', header: 'Ticket Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.ticketStatus)} label={r.ticketStatus} /> },
    { key: 'chk', header: 'Check-in Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.checkInStatus)} label={r.checkInStatus} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); setSelectedTicket(r); }}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Inspect</span>
        </Button>
      ),
    },
  ];

  const compColumns: TableColumn<ComplimentaryAllocationRecord>[] = [
    { key: 'ref', header: 'Allocation Ref', render: (r) => <span className="mono">{r.allocationRef}</span> },
    { key: 'evt', header: 'Event / Zone', render: (r) => `${r.eventTitle} · ${r.zoneName}` },
    { key: 'rec', header: 'Recipient', render: (r) => r.recipient },
    { key: 'by', header: 'Assigned By', render: (r) => r.assignedBy },
    { key: 'qty', header: 'Assigned / Returned / Rem', align: 'right', render: (r) => `${r.assignedQty} / ${r.returnedQty} / ${r.remainingBalance}` },
    { key: 'dt', header: 'Date', render: (r) => r.allocationDate },
    { key: 'sync', header: 'Sync Source', render: (r) => <StatusBadge tone={r.syncScope === 'Server Synced' ? 'success' : 'warning'} label={r.syncScope} /> },
    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'ticket')} label={r.status} /> },
  ];

  const tabs: SubNavTabItem<TicketsTab>[] = [
    { id: 'inventory', label: 'Inventory by Event & Zone' },
    { id: 'tickets', label: 'Issued Tickets' },
    { id: 'complimentary', label: 'Complimentary Allocations' },
    { id: 'alerts', label: 'Inventory Alerts' },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-tickets-inventory.csv',
      ['Ticket Ref', 'Booking Ref', 'Event', 'Zone', 'Category', 'Status', 'Check-in Status'],
      (res.data?.tickets ?? []).map((t) => [t.ticketRef, t.bookingRef, t.eventTitle, t.zoneName, t.ticketCategory, t.ticketStatus, t.checkInStatus])
    );
    pushToast({ tone: 'success', title: 'Ticket & inventory data exported' });
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Business' }, { label: 'Tickets & Inventory' }]}
        title="Tickets & Inventory"
        subtitle="Monitor zone capacity, ticket issuance, QR lookup integrity, and complimentary ticket allocations."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Tickets</span>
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

      <SubNavTabs tabs={tabs} activeTab={tab} onChange={setTab} ariaLabel="Ticket & inventory views" />

      {tab === 'inventory' && (
        <div className="tab-content-stack">
          <ChartCard
            title="Ticket & Inventory Utilization"
            summary={
              res.status === 'ready' && res.data?.summary?.utilizationPct !== undefined && res.data?.summary?.utilizationPct !== null
                ? `${formatNumber(res.data.summary.sold ?? 0)} sold · ${formatNumber(res.data.summary.available ?? 0)} available · ${res.data.summary.utilizationPct}% utilized.`
                : 'Sold versus available tickets, holds, complimentary allocations, and zone utilization.'
            }
            badge={
              (res.data?.inventoryRows ?? []).filter((r) => r.available < 0).length > 0 ? (
                <StatusBadge
                  tone="danger"
                  label={`${(res.data?.inventoryRows ?? []).filter((r) => r.available < 0).length} Negative Inventory Anomaly`}
                />
              ) : undefined
            }
            status={
              res.status === 'error'
                ? 'error'
                : res.status === 'unavailable'
                  ? 'unavailable'
                  : (res.data?.eventSummaries?.length ?? res.data?.inventoryRows?.length ?? 0) > 0
                    ? 'ready'
                    : 'empty'
            }
            unavailableReason={res.unavailableReason}
            emptyReason="No event or zone inventory records available for this period."
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            chartView={
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
                <RankedComparisonBars
                  items={(
                    res.data?.eventSummaries ??
                    (res.data?.inventoryRows ?? []).slice(0, 6).map((r) => ({
                      eventRef: r.id,
                      eventTitle: `${r.eventTitle} (${r.zoneName})`,
                      capacity: r.capacity,
                      sold: r.sold,
                      available: r.available,
                      free: r.free,
                    }))
                  ).map((e) => ({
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
                {res.data?.summary && (
                  <div className="tw-separator-top metric-strip-grid">
                    <div className="mini-stat">
                      <span className="type-footnote">Sell-Through</span>
                      <strong className="tabular">{res.data.summary.sellThroughPct !== null && res.data.summary.sellThroughPct !== undefined ? `${res.data.summary.sellThroughPct}%` : '—'}</strong>
                    </div>
                    <div className="mini-stat">
                      <span className="type-footnote">Utilization</span>
                      <strong className="tabular">{res.data.summary.utilizationPct !== null && res.data.summary.utilizationPct !== undefined ? `${res.data.summary.utilizationPct}%` : '—'}</strong>
                    </div>
                    <div className="mini-stat">
                      <span className="type-footnote">Sold-out / Low Inv</span>
                      <strong className="tabular">
                        {res.data.summary.soldOutEventsCount ?? 0} / {res.data.summary.lowInventoryEventsCount ?? 0}
                      </strong>
                    </div>
                  </div>
                )}
              </div>
            }
            tableView={
              <table className="tw-table">
                <thead>
                  <tr>
                    <th>Event / Zone</th>
                    <th className="num">Capacity</th>
                    <th className="num">Sold</th>
                    <th className="num">Available</th>
                    <th className="num">Free</th>
                  </tr>
                </thead>
                <tbody>
                  {(res.data?.eventSummaries ??
                    (res.data?.inventoryRows ?? []).map((r) => ({
                      eventRef: r.id,
                      eventTitle: `${r.eventTitle} (${r.zoneName})`,
                      capacity: r.capacity,
                      sold: r.sold,
                      available: r.available,
                      free: r.free,
                    }))
                  ).map((e) => (
                    <tr key={e.eventRef}>
                      <td>{e.eventTitle}</td>
                      <td className="num">{formatNumber(e.capacity)}</td>
                      <td className="num">{formatNumber(e.sold)}</td>
                      <td className="num">{formatNumber(e.available)}</td>
                      <td className="num">{formatNumber(e.free)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            }
          />

          <section className="tw-card">
            <DataTable
              viewId="tickets.inventory"
              cardColumns={2}
              columns={inventoryColumns}
              rows={res.data?.inventoryRows ?? []}
              rowKey={(r) => r.id}
              status={res.status}
              unavailableReason={res.unavailableReason}
              errorMessage={res.errorMessage}
              onRetry={() => void res.reload()}
              emptyTitle="No inventory records found"
              emptyDescription="Event zone and ticket category capacity rows appear here."
              searchQuery={search}
              onSearchChange={setSearch}
              searchPlaceholder="Search event, zone, or category..."
              enableColumnChooser
              enablePagination
              onRowClick={(r) => setSelectedInventory(r)}
              renderCard={(r) => (
                <RecordCard
                  title={`${r.zoneName} · ${r.categoryName}`}
                  subtitle={`${r.eventTitle} · ${r.organizerName}`}
                  badges={<StatusBadge tone={resolveStatusTone(r.available < 0 ? 'Anomaly' : r.status, 'ticket')} label={r.status} />}
                  fields={[
                    { label: 'Capacity', value: formatNumber(r.capacity), tabular: true },
                    { label: 'Sold', value: formatNumber(r.sold), tabular: true },
                    { label: 'Reserved', value: formatNumber(r.reserved), tabular: true },
                    { label: 'Available', value: r.available < 0 ? <StatusBadge tone="danger" label={`${r.available} Anomaly`} /> : formatNumber(r.available), tabular: true },
                    { label: 'Complimentary', value: formatNumber(r.free), tabular: true },
                    { label: 'Sell-Through', value: r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—', tabular: true },
                  ]}
                  onClick={() => setSelectedInventory(r)}
                  actions={
                    <Button size="sm" variant="tertiary" onClick={() => setSelectedInventory(r)}>
                      <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                      <span>Inspect</span>
                    </Button>
                  }
                />
              )}
            />
          </section>
        </div>
      )}

      {tab === 'tickets' && (
        <section className="tw-card">
          <DataTable
            viewId="tickets.issued"
            cardColumns={2}
            columns={ticketColumns}
            rows={res.data?.tickets ?? []}
            rowKey={(r) => r.ticketRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            errorMessage={res.errorMessage}
            onRetry={() => void res.reload()}
            emptyTitle="No tickets issued"
            emptyDescription="Issued tickets matching active filters appear here."
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search ticket ref, booking ref, customer, or QR lookup ID..."
            enableColumnChooser
            enablePagination
            onRowClick={setSelectedTicket}
            renderCard={(r) => (
              <RecordCard
                title={r.ticketRef}
                subtitle={`${r.eventTitle} · ${r.zoneName} (${r.ticketCategory})`}
                badges={
                  <>
                    <StatusBadge tone={resolveStatusTone(r.ticketStatus)} label={r.ticketStatus} />
                    <StatusBadge tone={resolveStatusTone(r.checkInStatus)} label={r.checkInStatus} />
                  </>
                }
                fields={[
                  { label: 'Booking Ref', value: r.bookingRef, mono: true },
                  { label: 'Customer', value: r.customerMasked },
                  { label: 'Price', value: formatCurrency(r.price, r.currency), tabular: true },
                  { label: 'Issued Date', value: r.issuedDate.slice(0, 10), tabular: true },
                ]}
                onClick={() => setSelectedTicket(r)}
                actions={
                  <Button size="sm" variant="tertiary" onClick={() => setSelectedTicket(r)}>
                    <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Inspect</span>
                  </Button>
                }
              />
            )}
          />
        </section>
      )}

      {tab === 'complimentary' && (
        <section className="tw-card">
          <p className="type-footnote">
            Note: Organizer complimentary allocations stored locally on scanner/admin devices are tagged separately until centrally synced.
          </p>
          <DataTable
            viewId="tickets.complimentary"
            cardColumns={2}
            columns={compColumns}
            rows={res.data?.complimentaryAllocations ?? []}
            rowKey={(r) => r.allocationRef}
            status={res.status}
            unavailableReason={res.unavailableReason}
            emptyTitle="No complimentary allocations found"
            emptyDescription="Complimentary ticket assignments appear here."
            searchQuery={search}
            onSearchChange={setSearch}
            searchPlaceholder="Search allocation ref, recipient, or event..."
            enablePagination
            renderCard={(r) => (
              <RecordCard
                title={r.recipient}
                subtitle={`${r.allocationRef} · ${r.eventTitle} · ${r.zoneName}`}
                badges={
                  <>
                    <StatusBadge tone={r.syncScope === 'Server Synced' ? 'success' : 'warning'} label={r.syncScope} />
                    <StatusBadge tone={resolveStatusTone(r.status, 'ticket')} label={r.status} />
                  </>
                }
                fields={[
                  { label: 'Assigned By', value: r.assignedBy },
                  { label: 'Assigned / Returned / Rem', value: `${r.assignedQty} / ${r.returnedQty} / ${r.remainingBalance}`, tabular: true },
                  { label: 'Allocation Date', value: r.allocationDate.slice(0, 10), tabular: true },
                ]}
              />
            )}
          />
        </section>
      )}

      {tab === 'alerts' && (
        <section className="tw-card">
          <h2 className="type-headline">Inventory Anomalies &amp; Alerts</h2>
          {(res.data?.alerts ?? []).length === 0 ? (
            <div className="tw-recessed type-callout">No sold-out, low-inventory, allocation mismatch, or negative inventory anomalies detected.</div>
          ) : (
            <div className="feed-list">
              {(res.data?.alerts ?? []).map((a) => (
                <div key={a.id} className="feed-item">
                  <div>
                    <StatusBadge tone={a.severity === 'critical' ? 'danger' : 'warning'} label={a.title} />
                    <div className="type-callout" style={{ marginTop: 4 }}>{a.eventTitle} — {a.detail}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <DetailDrawer
        open={Boolean(selectedTicket)}
        title={selectedTicket?.ticketRef ?? 'Ticket Detail'}
        subtitle={selectedTicket?.eventTitle}
        onClose={() => setSelectedTicket(null)}
      >
        {selectedTicket && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="tw-recessed" style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
              <QrCode size={28} strokeWidth={1.5} aria-hidden="true" />
              <div>
                <div className="type-callout" style={{ color: 'var(--text-primary)' }}>Protected QR Reference</div>
                <div className="type-footnote mono">{selectedTicket.qrLookupTokenMasked ?? 'Safe lookup verified server-side'}</div>
              </div>
            </div>
            <div className="mini-stat"><span className="type-footnote">Booking Ref</span><strong className="mono">{selectedTicket.bookingRef}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Customer</span><strong>{selectedTicket.customerMasked}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Zone &amp; Category</span><strong>{selectedTicket.zoneName} · {selectedTicket.ticketCategory}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Ticket Status</span><StatusBadge tone={resolveStatusTone(selectedTicket.ticketStatus)} label={selectedTicket.ticketStatus} /></div>
            <div className="mini-stat"><span className="type-footnote">Entry / Check-in</span><StatusBadge tone={resolveStatusTone(selectedTicket.checkInStatus)} label={selectedTicket.checkInStatus} /></div>
          </div>
        )}
      </DetailDrawer>

      <DetailDrawer
        open={Boolean(selectedInventory)}
        title={selectedInventory?.eventTitle ?? 'Inventory Detail'}
        subtitle={selectedInventory ? `${selectedInventory.organizerName} · ${selectedInventory.zoneName}` : undefined}
        onClose={() => setSelectedInventory(null)}
      >
        {selectedInventory && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div className="mini-stat"><span className="type-footnote">Zone &amp; Category</span><strong>{selectedInventory.zoneName} · {selectedInventory.categoryName}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Capacity / Sold</span><strong className="tabular">{formatNumber(selectedInventory.capacity)} / {formatNumber(selectedInventory.sold)}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Available / Reserved</span><strong className="tabular">{formatNumber(selectedInventory.available)} / {formatNumber(selectedInventory.reserved)}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Complimentary</span><strong className="tabular">{formatNumber(selectedInventory.free)}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Sell-Through</span><strong className="tabular">{selectedInventory.sellThroughPct !== null ? `${selectedInventory.sellThroughPct}%` : '—'}</strong></div>
            <div className="mini-stat"><span className="type-footnote">Status</span><StatusBadge tone={resolveStatusTone(selectedInventory.available < 0 ? 'Anomaly' : selectedInventory.status, 'ticket')} label={selectedInventory.status} /></div>
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
