import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye, Shield } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { deriveCustomerSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { CustomerRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface CustomersApiResponse {
  summary?: {
    total?: number | null;
    newCustomersLast7d?: number | null;
    activeCustomers?: number | null;
    repeatRatePct?: number | null;
  };
  items: CustomerRecord[];
}

type CustomerTab = 'profile' | 'bookings' | 'tickets' | 'financials' | 'activity';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'accountStatus', label: 'Account status', type: 'select', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }, { value: 'Suspended', label: 'Suspended' }] },
  { key: 'buyerSegment', label: 'Buyer type', type: 'select', options: [{ value: 'First-Time', label: 'First-Time Buyer' }, { value: 'Returning', label: 'Returning Buyer' }] },
  { key: 'country', label: 'Country', type: 'text', placeholder: 'Country' },
  { key: 'city', label: 'City', type: 'text', placeholder: 'City' },
  { key: 'regDateFrom', label: 'Registered from', type: 'date' },
];

export function CustomersPage() {
  const { customerId } = useParams<{ customerId?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();

  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canSeeSensitivePii = can('customers', 'sensitive');
  const canExport = can('customers', 'export');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedRef, setSelectedRef] = useState<string | null>(customerId ?? null);
  const [detailTab, setDetailTab] = useState<CustomerTab>('profile');

  useEffect(() => {
    setSelectedRef(customerId ?? null);
  }, [customerId]);

  const res = useAsyncResource<CustomersApiResponse>(
    '/api/super-admin/customers',
    { ...filterVals, q: search },
    'Customer directory source is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((c) => ({
        id: c.customerRef,
        category: 'Customers',
        title: canSeeSensitivePii ? c.name : c.customerRef,
        identifier: c.customerRef,
        meta: `${c.city}, ${c.country} · ${c.accountStatus}`,
        path: `/customers/${c.customerRef}`,
      }))
    );
  }, [canSeeSensitivePii, items, res.status]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (filterVals.accountStatus && c.accountStatus !== filterVals.accountStatus) return false;
      if (filterVals.buyerSegment && c.buyerSegment !== filterVals.buyerSegment) return false;
      if (filterVals.country && !c.country.toLowerCase().includes(filterVals.country.toLowerCase())) return false;
      if (filterVals.city && !c.city.toLowerCase().includes(filterVals.city.toLowerCase())) return false;
      if (q) {
        const hay = `${c.name} ${c.customerRef} ${c.email} ${c.phoneMasked} ${c.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const selectedCustomer = useMemo(
    () => items.find((c) => c.customerRef === selectedRef) ?? null,
    [items, selectedRef]
  );

  const hasActiveFilter = Boolean(search.trim() || Object.values(filterVals).some(Boolean));

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const s = hasActiveFilter ? undefined : res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveCustomerSummary(hasActiveFilter ? filteredItems : items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(s?.total, d?.total);
    const new7d = pick(s?.newCustomersLast7d, d?.newCustomersLast7d);
    const active = pick(s?.activeCustomers, d?.activeCustomers);
    const repeatPct = pick(s?.repeatRatePct, d?.repeatRatePct);

    return [
      {
        id: 'total',
        label: 'Total Customers',
        value: fmt(total),
        sublabel: 'Distinct registered accounts',
        tooltip: 'Distinct registered customer records in the current dataset.',
        status: st(total),
      },
      {
        id: 'new_7d',
        label: 'New Customers — Last 7 Days',
        value: fmt(new7d),
        sublabel: 'Preceding 7 calendar days (IST)',
        tooltip: 'Distinct customers registered during the preceding 7 calendar days in Asia/Kolkata (IST) timezone.',
        status: st(new7d),
      },
      {
        id: 'active',
        label: 'Active Customers',
        value: fmt(active),
        sublabel: 'Active account status',
        tooltip: 'Distinct customer accounts meeting the documented Active account status definition.',
        status: st(active),
      },
      {
        id: 'repeat',
        label: 'Repeat Customer Rate',
        value: repeatPct !== undefined && repeatPct !== null ? `${repeatPct}%` : null,
        sublabel:
          d && d.buyersWithQualifyingBookings > 0
            ? `${formatNumber(d.repeatBuyers)} of ${formatNumber(d.buyersWithQualifyingBookings)} buyers`
            : 'Share of buyers with >1 booking',
        tooltip: 'Customers with more than one qualifying booking divided by all customers with at least one qualifying booking (excludes zero-booking accounts and avoids double-counting).',
        status: repeatPct !== undefined && repeatPct !== null ? st(repeatPct) : isErr ? 'error' : 'unavailable',
      },
    ];
  }, [filteredItems, hasActiveFilter, items, res.data, res.status]);

  const maskEmail = (email: string) => {
    if (canSeeSensitivePii) return email;
    const [u, d] = email.split('@');
    return `${u?.slice(0, 1) ?? '*'}***@${d ?? '***'}`;
  };

  const columns: TableColumn<CustomerRecord>[] = [
    {
      key: 'name',
      header: 'Customer',
      sortValue: (r) => r.name,
      render: (r) => (
        <div>
          <strong>{canSeeSensitivePii ? r.name : `${r.name.slice(0, 1)}***`}</strong>
          <div className="type-footnote mono">{r.customerRef}</div>
        </div>
      ),
    },
    { key: 'email', header: 'Email', render: (r) => maskEmail(r.email) },
    { key: 'phone', header: 'Phone', render: (r) => <span className="tabular">{r.phoneMasked}</span> },
    { key: 'city', header: 'City / Country', render: (r) => `${r.city}, ${r.country}` },
    { key: 'reg', header: 'Registered', defaultHidden: true, sortValue: (r) => r.registrationDate, render: (r) => r.registrationDate },
    { key: 'bookings', header: 'Bookings', align: 'right', sortValue: (r) => r.totalBookings, render: (r) => formatNumber(r.totalBookings) },
    { key: 'tickets', header: 'Tickets', align: 'right', sortValue: (r) => r.ticketsPurchased, render: (r) => formatNumber(r.ticketsPurchased) },
    {
      key: 'spend',
      header: 'Qualifying Spend',
      align: 'right',
      sortValue: (r) => r.qualifyingSpend ?? -1,
      render: (r) => (!canSeeMoney ? '••••' : r.qualifyingSpend !== null ? formatCurrency(r.qualifyingSpend, r.currency) : '—'),
    },
    {
      key: 'refunds',
      header: 'Refund Total',
      align: 'right',
      defaultHidden: true,
      render: (r) => (!canSeeMoney ? '••••' : r.refundTotal !== null ? formatCurrency(r.refundTotal, r.currency) : '—'),
    },
    { key: 'last', header: 'Last Booking', sortValue: (r) => r.lastBookingDate ?? '', render: (r) => r.lastBookingDate ?? '—' },
    {
      key: 'status',
      header: 'Status',
      render: (r) => <StatusBadge tone={resolveStatusTone(r.accountStatus)} label={r.accountStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button size="sm" variant="tertiary" onClick={(e) => { e.stopPropagation(); navigate(`/customers/${r.customerRef}`); }}>
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>Profile</span>
        </Button>
      ),
    },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-customers.csv',
      ['Customer Ref', 'Email (Masked by Permission)', 'Phone (Masked)', 'City', 'Total Bookings', 'Tickets Purchased', 'Qualifying Spend', 'Status'],
      filteredItems.map((c) => [
        c.customerRef,
        maskEmail(c.email),
        c.phoneMasked,
        c.city,
        c.totalBookings,
        c.ticketsPurchased,
        canSeeMoney ? c.qualifyingSpend : 'Restricted',
        c.accountStatus,
      ])
    );
    pushToast({ tone: 'success', title: 'Customer list exported', description: 'PII masking applied per active permissions.' });
  }

  if (selectedRef) {
    const tabs: SubNavTabItem<CustomerTab>[] = [
      { id: 'profile', label: 'Profile' },
      { id: 'bookings', label: 'Bookings' },
      { id: 'tickets', label: 'Tickets' },
      { id: 'financials', label: 'Financial History' },
      { id: 'activity', label: 'Activity' },
    ];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Customers', to: '/customers' },
            { label: selectedCustomer?.customerRef ?? selectedRef },
          ]}
          title={selectedCustomer ? (canSeeSensitivePii ? selectedCustomer.name : selectedCustomer.customerRef) : `Customer ${selectedRef}`}
          subtitle="Customer profile, bookings, issued tickets, qualifying spend, and PII-protected account timeline."
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/customers')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Customers</span>
            </Button>
          }
        />

        <SubNavTabs tabs={tabs} activeTab={detailTab} onChange={setDetailTab} ariaLabel="Customer sections" />

        {!selectedCustomer ? (
          <section className="tw-card">
            <h2 className="type-headline">Customer Profile</h2>
            <p className="type-callout">Connect the customer directory source to load profile and booking history for {selectedRef}.</p>
          </section>
        ) : (
          <>
            {detailTab === 'profile' && (
              <section className="tw-card">
                <div className="kpi-card-top">
                  <h2 className="type-headline">Account Profile</h2>
                  <span className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <Shield size={13} strokeWidth={1.5} aria-hidden="true" />
                    {canSeeSensitivePii ? 'Sensitive PII visible by role permission' : 'PII masked by default'}
                  </span>
                </div>
                <div className="position-grid-2">
                  <div className="mini-stat"><span className="type-footnote">Customer Reference</span><strong className="mono">{selectedCustomer.customerRef}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Email</span><strong>{maskEmail(selectedCustomer.email)}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Phone</span><strong className="tabular">{selectedCustomer.phoneMasked}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">City / Country</span><strong>{selectedCustomer.city}, {selectedCustomer.country}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Registered</span><strong>{selectedCustomer.registrationDate}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedCustomer.accountStatus)} label={selectedCustomer.accountStatus} /></div>
                </div>
              </section>
            )}

            {detailTab === 'bookings' && (
              <section className="tw-card">
                <DataTable
                  viewId="customers.detail.bookings"
                  cardColumns={2}
                  columns={[
                    { key: 'ref', header: 'Booking Ref', render: (r: { id: string }) => r.id },
                    { key: 'ev', header: 'Event', render: () => '—' },
                    { key: 'qty', header: 'Qty', align: 'right', render: () => '—' },
                    { key: 'amt', header: 'Value', align: 'right', render: () => '—' },
                    { key: 'st', header: 'Status', render: () => '—' },
                  ]}
                  rows={[]}
                  rowKey={(r: { id: string }) => r.id}
                  emptyTitle="No bookings found"
                  emptyDescription="No bookings found for this customer account."
                  renderCard={(r: { id: string }) => (
                    <RecordCard title={r.id} fields={[{ label: 'Status', value: '—' }]} />
                  )}
                />
              </section>
            )}

            {detailTab === 'tickets' && (
              <section className="tw-card">
                <DataTable
                  viewId="customers.detail.tickets"
                  cardColumns={2}
                  columns={[
                    { key: 'tref', header: 'Ticket Ref', render: (r: { id: string }) => r.id },
                    { key: 'ev', header: 'Event', render: () => '—' },
                    { key: 'zn', header: 'Zone / Category', render: () => '—' },
                    { key: 'st', header: 'Status', render: () => '—' },
                    { key: 'chk', header: 'Check-in', render: () => '—' },
                  ]}
                  rows={[]}
                  rowKey={(r: { id: string }) => r.id}
                  emptyTitle="No tickets issued"
                  emptyDescription="No issued tickets associated with this customer."
                  renderCard={(r: { id: string }) => (
                    <RecordCard title={r.id} fields={[{ label: 'Status', value: '—' }]} />
                  )}
                />
              </section>
            )}

            {detailTab === 'financials' && (
              <section className="tw-card">
                <h2 className="type-headline">Financial Summary</h2>
                <div className="metric-strip-grid">
                  <div className="mini-stat"><span className="type-footnote">Qualifying Spend</span><strong className="tabular">{canSeeMoney && selectedCustomer.qualifyingSpend !== null ? formatCurrency(selectedCustomer.qualifyingSpend, selectedCustomer.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Refunds</span><strong className="tabular">{canSeeMoney && selectedCustomer.refundTotal !== null ? formatCurrency(selectedCustomer.refundTotal, selectedCustomer.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Buyer Segment</span><strong>{selectedCustomer.buyerSegment}</strong></div>
                </div>
              </section>
            )}

            {detailTab === 'activity' && (
              <section className="tw-card">
                <h2 className="type-headline">Account Activity</h2>
                <Timeline entries={[]} />
              </section>
            )}
          </>
        )}
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Business' }, { label: 'Customers' }]}
        title="Customers"
        subtitle="Customer accounts, purchase behavior, masked PII protection, and geographic breakdown."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Customers</span>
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
          viewId="customers.list"
          cardColumns={2}
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.customerRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          onRefresh={() => void res.reload()}
          lastUpdated={res.lastUpdated}
          emptyTitle="No customers found"
          emptyDescription="No customer accounts match the active search or filters."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search name, customer ref, masked phone/email, or city..."
          enableColumnChooser
          enablePagination
          onExport={canExport ? handleExport : undefined}
          onRowClick={(r) => navigate(`/customers/${r.customerRef}`)}
          renderCard={(r) => (
            <RecordCard
              title={canSeeSensitivePii ? r.name : `${r.name.slice(0, 1)}***`}
              subtitle={`${r.customerRef} · ${r.city}, ${r.country}`}
              badges={
                <>
                  <StatusBadge tone={r.buyerSegment === 'Returning' ? 'info' : 'neutral'} label={r.buyerSegment} />
                  <StatusBadge tone={resolveStatusTone(r.accountStatus)} label={r.accountStatus} />
                </>
              }
              fields={[
                { label: 'Email', value: maskEmail(r.email) },
                { label: 'Phone', value: r.phoneMasked, tabular: true },
                { label: 'Bookings', value: formatNumber(r.totalBookings), tabular: true },
                { label: 'Tickets Purchased', value: formatNumber(r.ticketsPurchased), tabular: true },
                {
                  label: 'Qualifying Spend',
                  value: !canSeeMoney ? '••••' : r.qualifyingSpend !== null ? formatCurrency(r.qualifyingSpend, r.currency) : '—',
                  tabular: true,
                },
                {
                  label: 'Refund Total',
                  value: !canSeeMoney ? '••••' : r.refundTotal !== null ? formatCurrency(r.refundTotal, r.currency) : '—',
                  tabular: true,
                },
                { label: 'Last Booking', value: r.lastBookingDate ? r.lastBookingDate.slice(0, 10) : '—', tabular: true },
                { label: 'Registered', value: r.registrationDate.slice(0, 10), tabular: true },
              ]}
              onClick={() => navigate(`/customers/${r.customerRef}`)}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => navigate(`/customers/${r.customerRef}`)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Profile</span>
                </Button>
              }
            />
          )}
        />
      </section>
    </div>
  );
}
