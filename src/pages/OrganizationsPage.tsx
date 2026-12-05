import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Download, Eye, Settings2, ShieldCheck } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { canViewFinancialAmounts } from '../auth/permissions';
import { useAuth } from '../auth/AuthContext';
import { Button } from '../components/ui/Button';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { DataTable, type TableColumn } from '../components/ui/DataTable';
import { DetailDrawer } from '../components/ui/DetailDrawer';
import { FormField } from '../components/ui/FormField';
import { RadioGroup, TextField } from '../components/ui/controls';
import { ModuleFilterBar, type ModuleFilterField } from '../components/ui/ModuleFilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { RecordCard } from '../components/ui/RecordCard';
import { StatusBadge } from '../components/ui/StatusBadge';
import { SubNavTabs, type SubNavTabItem } from '../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../components/ui/SummaryKpiGrid';
import { Timeline, type TimelineEntry } from '../components/ui/Timeline';
import { useToast } from '../components/ui/Toast';
import { deriveOrganizationSummary } from '../data/dataDerivation';
import { useAsyncResource } from '../hooks/useAsyncResource';
import { mutateApiResource } from '../services/apiClient';
import { registerSearchableRecords } from '../services/globalRecordIndex';
import type { CurrencyCode } from '../types/dashboard';
import type { OrganizationRecord } from '../types/entities';
import { exportRowsToCsv } from '../utils/exportCsv';
import { formatCurrency, formatNumber } from '../utils/formatters';
import { resolveStatusTone } from '../utils/statusTone';

interface OrganizationsApiResponse {
  summary?: {
    total?: number | null;
    active?: number | null;
    withoutEvents?: number | null;
    suspended?: number | null;
  };
  items: OrganizationRecord[];
}

interface OrgTeamMemberRow {
  memberId: string;
  name: string;
  role: string;
  email: string;
  phoneMasked: string;
  status: string;
  invitationStatus?: string;
  scope?: string;
  assignedEvents: number;
  createdDate: string;
}

type OrgDetailTab = 'overview' | 'events' | 'financials' | 'team' | 'bookings' | 'activity' | 'configuration';

const FILTER_FIELDS: ModuleFilterField[] = [
  { key: 'accountStatus', label: 'Account status', type: 'select', options: [{ value: 'Active', label: 'Active' }, { value: 'Inactive', label: 'Inactive' }, { value: 'Suspended', label: 'Suspended' }] },
  { key: 'collectionModel', label: 'Collection model', type: 'select', options: [{ value: 'platform', label: 'Platform (Model A)' }, { value: 'organizer', label: 'Organizer (Model B)' }] },
  { key: 'financialConfigStatus', label: 'Financial config', type: 'select', options: [{ value: 'Configured', label: 'Configured' }, { value: 'Needs Configuration', label: 'Needs Configuration' }] },
  { key: 'hasEvents', label: 'Event activity', type: 'select', options: [{ value: 'with_events', label: 'With events' }, { value: 'without_events', label: 'Without events' }] },
  { key: 'country', label: 'Country', type: 'text', placeholder: 'Filter country' },
  { key: 'state', label: 'State', type: 'text', placeholder: 'Filter state' },
  { key: 'city', label: 'City', type: 'text', placeholder: 'Filter city' },
  { key: 'regDateFrom', label: 'Registered from', type: 'date' },
];

export function OrganizationsPage() {
  const { orgId } = useParams<{ orgId?: string }>();
  const navigate = useNavigate();
  const { user, can } = useAuth();
  const { pushToast } = useToast();
  const canSeeMoney = canViewFinancialAmounts(user.role);
  const canExport = can('organizations', 'export');
  const canEdit = can('organizations', 'edit');
  const canManage = can('organizations', 'manage');

  const [search, setSearch] = useState('');
  const [filterVals, setFilterVals] = useState<Record<string, string>>({});
  const [selectedOrgRef, setSelectedOrgRef] = useState<string | null>(orgId ?? null);
  const [detailTab, setDetailTab] = useState<OrgDetailTab>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({ contactPerson: '', email: '', collectionModel: 'platform' as 'platform' | 'organizer' });
  const [formError, setFormError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [selectedTeamMember, setSelectedTeamMember] = useState<OrgTeamMemberRow | null>(null);

  useEffect(() => {
    setSelectedOrgRef(orgId ?? null);
  }, [orgId]);

  const res = useAsyncResource<OrganizationsApiResponse>(
    '/api/super-admin/organizations',
    { ...filterVals, q: search },
    'Organization directory service is not connected.',
    { items: [] }
  );

  const items = res.data?.items ?? [];

  useEffect(() => {
    if (res.status !== 'ready' || items.length === 0) return;
    registerSearchableRecords(
      items.map((o) => ({
        id: o.orgRef,
        category: 'Organizations',
        title: o.name,
        identifier: o.orgRef,
        meta: `${o.city}, ${o.country} · ${o.accountStatus}`,
        path: `/organizations/${o.orgRef}`,
      }))
    );
  }, [items, res.status]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((o) => {
      if (filterVals.accountStatus && o.accountStatus !== filterVals.accountStatus) return false;
      if (filterVals.collectionModel && o.collectionModel !== filterVals.collectionModel) return false;
      if (filterVals.financialConfigStatus && o.financialConfigStatus !== filterVals.financialConfigStatus) return false;
      if (filterVals.hasEvents === 'with_events' && o.totalEvents <= 0) return false;
      if (filterVals.hasEvents === 'without_events' && o.totalEvents > 0) return false;
      if (filterVals.country && !o.country.toLowerCase().includes(filterVals.country.toLowerCase())) return false;
      if (filterVals.state && !o.state.toLowerCase().includes(filterVals.state.toLowerCase())) return false;
      if (filterVals.city && !o.city.toLowerCase().includes(filterVals.city.toLowerCase())) return false;
      if (q) {
        const hay = `${o.name} ${o.orgRef} ${o.contactPerson} ${o.email} ${o.phoneMasked} ${o.city}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filterVals, search]);

  const selectedOrg = useMemo(
    () => items.find((o) => o.orgRef === selectedOrgRef) ?? null,
    [items, selectedOrgRef]
  );

  const hasActiveFilter = Boolean(search.trim() || Object.values(filterVals).some(Boolean));

  const kpis: SimpleKpiMetric[] = useMemo(() => {
    const sum = hasActiveFilter ? undefined : res.data?.summary;
    const isErr = res.status === 'error';
    const isOk = res.status === 'ready';
    const d = isOk ? deriveOrganizationSummary(hasActiveFilter ? filteredItems : items) : null;
    const pick = (explicit: number | null | undefined, derived: number | null | undefined) =>
      explicit !== undefined && explicit !== null ? explicit : derived;
    const st = (v: number | null | undefined): SimpleKpiMetric['status'] =>
      isErr ? 'error' : !isOk || v === undefined || v === null ? 'unavailable' : 'ready';
    const fmt = (v: number | null | undefined) => (v !== undefined && v !== null ? formatNumber(v) : null);

    const total = pick(sum?.total, d?.total);
    const active = pick(sum?.active, d?.active);
    const withoutEvents = pick(sum?.withoutEvents, d?.withoutEvents);
    const suspended = pick(sum?.suspended, d?.suspended);

    return [
      {
        id: 'total',
        label: 'Total Organizers',
        value: fmt(total),
        sublabel: 'Distinct registered organizers',
        tooltip: 'Distinct registered organizer accounts in the current dataset.',
        status: st(total),
      },
      {
        id: 'active',
        label: 'Active Organizers',
        value: fmt(active),
        sublabel: 'Active with ≥1 event',
        tooltip: 'Distinct organizers with Active status and at least 1 event created (mutually exclusive from Organizers Without Events and Suspended Organizers).',
        status: st(active),
      },
      {
        id: 'no_events',
        label: 'Organizers Without Events',
        value: fmt(withoutEvents),
        sublabel: 'Non-suspended · 0 events',
        tooltip: 'Distinct non-suspended organizers that have not created any events yet.',
        status: st(withoutEvents),
      },
      {
        id: 'suspended',
        label: 'Suspended Organizers',
        value: fmt(suspended),
        sublabel: 'Account status suspended',
        tooltip: 'Distinct organizers whose account status is Suspended.',
        status: st(suspended),
      },
    ];
  }, [filteredItems, hasActiveFilter, items, res.data, res.status]);

  const orgEventsRes = useAsyncResource<{ items: Array<{ eventRef: string; title: string; date: string; venue: string; city: string; status: string; capacity: number; sold: number; available: number; sellThroughPct: number | null }> }>(
    selectedOrg ? `/api/super-admin/organizations/${selectedOrg.orgRef}/events` : '',
    {},
    'Organization events source not connected.',
    { items: [] }
  );

  const orgTeamRes = useAsyncResource<{ items: OrgTeamMemberRow[] }>(
    selectedOrg ? `/api/super-admin/organizations/${selectedOrg.orgRef}/team` : '',
    {},
    'Organization member directory not connected.',
    { items: [] }
  );

  const orgBookingsRes = useAsyncResource<{ items: Array<{ bookingRef: string; customerMasked: string; eventTitle: string; qty: number; amount: number; currency: CurrencyCode; paymentStatus: string; bookingStatus: string; date: string }> }>(
    selectedOrg ? `/api/super-admin/organizations/${selectedOrg.orgRef}/bookings` : '',
    {},
    'Organization booking records source not connected.',
    { items: [] }
  );

  const orgActivityRes = useAsyncResource<{ items: TimelineEntry[] }>(
    selectedOrg ? `/api/super-admin/organizations/${selectedOrg.orgRef}/activity` : '',
    {},
    'Organization audit activity not connected.',
    { items: [] }
  );

  const columns: TableColumn<OrganizationRecord>[] = [
    {
      key: 'name',
      header: 'Organization',
      sortValue: (r) => r.name,
      render: (r) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
          <div className="tw-avatar" aria-hidden="true">
            {r.name.slice(0, 2).toUpperCase()}
          </div>
          <div>
            <strong>{r.name}</strong>
            <div className="type-footnote mono">{r.orgRef}</div>
          </div>
        </div>
      ),
    },
    { key: 'contact', header: 'Contact Person', sortValue: (r) => r.contactPerson, render: (r) => r.contactPerson },
    { key: 'email', header: 'Email', render: (r) => r.email },
    { key: 'phone', header: 'Phone', render: (r) => <span className="tabular">{r.phoneMasked}</span> },
    { key: 'location', header: 'City / State / Country', render: (r) => `${r.city}, ${r.state}, ${r.country}` },
    { key: 'events', header: 'Total / Active Events', align: 'right', sortValue: (r) => r.totalEvents, render: (r) => `${formatNumber(r.totalEvents)} / ${formatNumber(r.activeEvents)}` },
    { key: 'bookings', header: 'Bookings', align: 'right', sortValue: (r) => r.totalBookings, render: (r) => formatNumber(r.totalBookings) },
    { key: 'tickets', header: 'Tickets Sold', align: 'right', sortValue: (r) => r.ticketsSold, render: (r) => formatNumber(r.ticketsSold) },
    {
      key: 'gmv',
      header: 'GMV',
      align: 'right',
      sortValue: (r) => r.gmv ?? -1,
      render: (r) => (!canSeeMoney ? '••••' : r.gmv !== null ? formatCurrency(r.gmv, r.currency, true) : '—'),
    },
    {
      key: 'model',
      header: 'Collection Model',
      render: (r) => (
        <StatusBadge
          tone={resolveStatusTone(r.collectionModel, 'collectionModel')}
          label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
        />
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (r) => (
        <StatusBadge
          tone={resolveStatusTone(r.accountStatus, 'organization')}
          label={r.accountStatus}
        />
      ),
    },
    { key: 'regDate', header: 'Registered', defaultHidden: true, sortValue: (r) => r.registrationDate, render: (r) => r.registrationDate },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => (
        <Button
          size="sm"
          variant="tertiary"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organizations/${r.orgRef}`);
          }}
        >
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
          <span>View</span>
        </Button>
      ),
    },
  ];

  function handleExport() {
    if (!canExport) return;
    exportRowsToCsv(
      'ticketwale-organizations.csv',
      ['Organization', 'Reference', 'Contact', 'Email', 'City', 'Total Events', 'Bookings', 'Tickets Sold', 'GMV', 'Collection Model', 'Status'],
      filteredItems.map((o) => [
        o.name,
        o.orgRef,
        o.contactPerson,
        o.email,
        o.city,
        o.totalEvents,
        o.totalBookings,
        o.ticketsSold,
        canSeeMoney ? o.gmv : 'Restricted',
        o.collectionModel === 'platform' ? 'Platform (Model A)' : 'Organizer (Model B)',
        o.accountStatus,
      ])
    );
    pushToast({ tone: 'success', title: 'Organizations exported', description: `${filteredItems.length} records exported to CSV.` });
  }

  function submitEditValidation(e: React.FormEvent) {
    e.preventDefault();
    if (!editForm.contactPerson.trim() || !editForm.email.includes('@')) {
      setFormError('Enter a valid contact person and email address.');
      return;
    }
    setFormError('');
    setConfirmOpen(true);
  }

  async function confirmUpdateOrg() {
    setConfirmOpen(false);
    if (!selectedOrg) return;
    const outcome = await mutateApiResource(
      `/api/super-admin/organizations/${selectedOrg.orgRef}`,
      'PATCH',
      editForm,
      'Updating organization details requires a connected backend service.'
    );
    if (outcome.status === 'ready') {
      pushToast({ tone: 'success', title: 'Organization configuration updated', description: selectedOrg.name });
      setEditOpen(false);
      void res.reload();
    } else {
      pushToast({
        tone: outcome.status === 'unavailable' ? 'warning' : 'danger',
        title: outcome.status === 'unavailable' ? 'Update not submitted' : 'Update failed',
        description: outcome.status === 'unavailable' ? outcome.reason : outcome.message,
      });
    }
  }

  if (selectedOrgRef) {
    const detailTabs: SubNavTabItem<OrgDetailTab>[] = [
      { id: 'overview', label: 'Overview' },
      { id: 'events', label: 'Events' },
      { id: 'financials', label: 'Financials' },
      { id: 'team', label: 'Team' },
      { id: 'bookings', label: 'Bookings' },
      { id: 'activity', label: 'Activity' },
      { id: 'configuration', label: 'Configuration' },
    ];

    return (
      <div className="tab-content-stack">
        <PageHeader
          breadcrumbs={[
            { label: 'Overview', to: '/dashboard' },
            { label: 'Organizations', to: '/organizations' },
            { label: selectedOrg?.name ?? selectedOrgRef },
          ]}
          title={selectedOrg?.name ?? `Organization ${selectedOrgRef}`}
          subtitle={
            selectedOrg
              ? `${selectedOrg.orgRef} · ${selectedOrg.city}, ${selectedOrg.country}`
              : 'Organization profile, event performance, hybrid financial ledger, team, and configuration.'
          }
          lastUpdated={res.lastUpdated}
          onRefresh={() => void res.reload()}
          secondaryActions={
            <Button variant="tertiary" onClick={() => navigate('/organizations')}>
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>All Organizations</span>
            </Button>
          }
          primaryAction={
            canEdit && selectedOrg ? (
              <Button
                variant="primary"
                onClick={() => {
                  setEditForm({
                    contactPerson: selectedOrg.contactPerson,
                    email: selectedOrg.email,
                    collectionModel: selectedOrg.collectionModel,
                  });
                  setEditOpen(true);
                }}
              >
                <Settings2 size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Edit Configuration</span>
              </Button>
            ) : undefined
          }
        />

        <SubNavTabs tabs={detailTabs} activeTab={detailTab} onChange={setDetailTab} ariaLabel="Organization sections" />

        {!selectedOrg ? (
          <section className="tw-card">
            <h2 className="type-headline">Organization Details</h2>
            <p className="type-callout">
              {res.status === 'unavailable'
                ? 'Connect the Ticketwale organization service to inspect live records for this organization.'
                : `No record found for reference ${selectedOrgRef}.`}
            </p>
          </section>
        ) : (
          <>
            {detailTab === 'overview' && (
              <div className="grid-split-2">
                <section className="tw-card">
                  <h2 className="type-headline">Organization Profile</h2>
                  <div className="position-grid-2">
                    <div className="mini-stat"><span className="type-footnote">Reference</span><strong className="mono">{selectedOrg.orgRef}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedOrg.accountStatus, 'organization')} label={selectedOrg.accountStatus} /></div>
                    <div className="mini-stat"><span className="type-footnote">Contact</span><strong>{selectedOrg.contactPerson}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Email</span><strong>{selectedOrg.email}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Phone</span><strong className="tabular">{selectedOrg.phoneMasked}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Registered</span><strong>{selectedOrg.registrationDate}</strong></div>
                  </div>
                </section>
                <section className="tw-card">
                  <h2 className="type-headline">Activity &amp; Scale Summary</h2>
                  <div className="position-grid-2">
                    <div className="mini-stat"><span className="type-footnote">Total Events</span><strong className="tabular">{formatNumber(selectedOrg.totalEvents)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Active Events</span><strong className="tabular">{formatNumber(selectedOrg.activeEvents)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">Bookings</span><strong className="tabular">{formatNumber(selectedOrg.totalBookings)}</strong></div>
                    <div className="mini-stat"><span className="type-footnote">GMV</span><strong className="tabular">{canSeeMoney && selectedOrg.gmv !== null ? formatCurrency(selectedOrg.gmv, selectedOrg.currency) : '—'}</strong></div>
                  </div>
                </section>
              </div>
            )}

            {detailTab === 'events' && (
              <section className="tw-card">
                <h2 className="type-headline">Organization Events</h2>
                <DataTable
                  viewId="organizations.detail.events"
                  cardColumns={2}
                  columns={[
                    { key: 'title', header: 'Event', sortValue: (r) => r.title, render: (r) => <strong>{r.title}</strong> },
                    { key: 'date', header: 'Date', sortValue: (r) => r.date, render: (r) => r.date || '—' },
                    { key: 'venue', header: 'Venue', render: (r) => `${r.venue}, ${r.city}` },
                    { key: 'status', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'event')} label={r.status} /> },
                    { key: 'cap', header: 'Cap / Sold / Avail', align: 'right', render: (r) => `${formatNumber(r.capacity)} / ${formatNumber(r.sold)} / ${r.available}` },
                    { key: 'st', header: 'Sell-Through', align: 'right', render: (r) => (r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—') },
                  ]}
                  rows={orgEventsRes.data?.items ?? []}
                  rowKey={(r) => r.eventRef}
                  status={orgEventsRes.status === 'ready' ? 'ready' : orgEventsRes.status}
                  unavailableReason={orgEventsRes.unavailableReason}
                  errorMessage={orgEventsRes.errorMessage}
                  onRetry={() => void orgEventsRes.reload()}
                  enablePagination
                  onRowClick={(r) => navigate(`/events/${r.eventRef}`)}
                  renderCard={(r) => (
                    <RecordCard
                      title={r.title}
                      subtitle={`${r.venue}, ${r.city}`}
                      badges={<StatusBadge tone={resolveStatusTone(r.status, 'event')} label={r.status} />}
                      fields={[
                        { label: 'Event Date', value: r.date || '—', tabular: true },
                        { label: 'Sell-Through', value: r.sellThroughPct !== null ? `${r.sellThroughPct}%` : '—', tabular: true },
                        { label: 'Capacity / Sold / Avail', value: `${formatNumber(r.capacity)} / ${formatNumber(r.sold)} / ${formatNumber(r.available)}`, tabular: true, fullWidth: true },
                      ]}
                      footerMeta={r.eventRef}
                      onClick={() => navigate(`/events/${r.eventRef}`)}
                      actions={
                        <Button size="sm" variant="tertiary" onClick={() => navigate(`/events/${r.eventRef}`)}>
                          <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                          <span>Open Event</span>
                        </Button>
                      }
                    />
                  )}
                />
              </section>
            )}

            {detailTab === 'financials' && (
              <section className="tw-card">
                <h2 className="type-headline">Hybrid Financial Summary</h2>
                <div className="metric-strip-grid">
                  <div className="mini-stat"><span className="type-footnote">GMV</span><strong className="tabular">{canSeeMoney && selectedOrg.gmv !== null ? formatCurrency(selectedOrg.gmv, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Platform Collected (Model A)</span><strong className="tabular">{canSeeMoney && selectedOrg.platformCollectedTotal !== undefined && selectedOrg.platformCollectedTotal !== null ? formatCurrency(selectedOrg.platformCollectedTotal, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Organizer Collected (Model B)</span><strong className="tabular">{canSeeMoney && selectedOrg.organizerCollectedTotal !== undefined && selectedOrg.organizerCollectedTotal !== null ? formatCurrency(selectedOrg.organizerCollectedTotal, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Platform Revenue</span><strong className="tabular">{canSeeMoney && selectedOrg.platformRevenue !== undefined && selectedOrg.platformRevenue !== null ? formatCurrency(selectedOrg.platformRevenue, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Commission Assessed</span><strong className="tabular">{canSeeMoney && selectedOrg.commissionAssessed !== undefined && selectedOrg.commissionAssessed !== null ? formatCurrency(selectedOrg.commissionAssessed, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Commission Receivable</span><strong className="tabular">{canSeeMoney && selectedOrg.commissionReceivable !== undefined && selectedOrg.commissionReceivable !== null ? formatCurrency(selectedOrg.commissionReceivable, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Organizer Payable</span><strong className="tabular">{canSeeMoney && selectedOrg.organizerPayable !== undefined && selectedOrg.organizerPayable !== null ? formatCurrency(selectedOrg.organizerPayable, selectedOrg.currency) : '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Refunds / Payouts</span><strong>—</strong></div>
                </div>
              </section>
            )}

            {detailTab === 'team' && (() => {
              const teamMembers = orgTeamRes.data?.items ?? [];
              const roleCounts = {
                Admin: teamMembers.filter((m) => m.role === 'Admin').length,
                'Sub Admin': teamMembers.filter((m) => m.role === 'Sub Admin').length,
                'Gate Staff': teamMembers.filter((m) => m.role === 'Gate Staff').length,
              };
              const roleTone = (role: string) =>
                role === 'Admin' ? 'info' : role === 'Sub Admin' ? 'warning' : 'neutral';

              return (
                <div className="tab-content-stack">
                  <section className="tw-card" aria-label="Member Roles">
                    <div className="kpi-card-top">
                      <div>
                        <h2 className="type-headline">Member Roles</h2>
                        <p className="type-footnote" style={{ marginTop: 2 }}>
                          Organization-level access for {selectedOrg.name}. Strictly separate from internal Ticketwale platform Super Admin permissions.
                        </p>
                      </div>
                      <span className="type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap' }}>
                        <ShieldCheck size={14} strokeWidth={1.5} aria-hidden="true" />
                        Org-scoped roles only
                      </span>
                    </div>

                    <div className="org-role-summary-grid">
                      <div className="mini-stat">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                          <StatusBadge tone="info" label="Admin" />
                          <strong className="type-title tabular">{formatNumber(roleCounts.Admin)}</strong>
                        </div>
                        <span className="type-footnote">
                          Primary organization account owner; manages organization events, inventory, and team members.
                        </span>
                      </div>
                      <div className="mini-stat">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                          <StatusBadge tone="warning" label="Sub Admin" />
                          <strong className="type-title tabular">{formatNumber(roleCounts['Sub Admin'])}</strong>
                        </div>
                        <span className="type-footnote">
                          Delegated operations coordinator for assigned events, ticket categories, and booking oversight.
                        </span>
                      </div>
                      <div className="mini-stat">
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                          <StatusBadge tone="neutral" label="Gate Staff" />
                          <strong className="type-title tabular">{formatNumber(roleCounts['Gate Staff'])}</strong>
                        </div>
                        <span className="type-footnote">
                          Event entry validation operator assigned to specific events and venue gates.
                        </span>
                      </div>
                    </div>
                  </section>

                  <section className="tw-card">
                    <h2 className="type-headline">Organization Team Members</h2>
                    <DataTable
                      viewId="organizations.detail.team"
                      cardColumns={2}
                      columns={[
                        {
                          key: 'name',
                          header: 'Member',
                          sortValue: (r) => r.name,
                          render: (r) => (
                            <div>
                              <strong>{r.name}</strong>
                              <div className="type-footnote mono">{r.memberId}</div>
                            </div>
                          ),
                        },
                        { key: 'role', header: 'Organization Role', sortValue: (r) => r.role, render: (r) => <StatusBadge tone={roleTone(r.role)} label={r.role} /> },
                        {
                          key: 'contact',
                          header: 'Email / Contact',
                          render: (r) => (
                            <div>
                              <div>{r.email}</div>
                              <div className="type-footnote tabular">{r.phoneMasked}</div>
                            </div>
                          ),
                        },
                        {
                          key: 'scope',
                          header: 'Assigned Events / Scope',
                          render: (r) => r.scope ?? `${formatNumber(r.assignedEvents)} assigned event(s)`,
                        },
                        {
                          key: 'inv',
                          header: 'Invitation',
                          render: (r) => (
                            <StatusBadge
                              tone={resolveStatusTone(r.invitationStatus ?? (r.status === 'Pending Invitation' ? 'Pending' : 'Accepted'), 'team')}
                              label={r.invitationStatus ?? (r.status === 'Pending Invitation' ? 'Pending' : 'Accepted')}
                            />
                          ),
                        },
                        { key: 'st', header: 'Account Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.status, 'team')} label={r.status} /> },
                        { key: 'dt', header: 'Date Added', sortValue: (r) => r.createdDate, render: (r) => r.createdDate },
                        {
                          key: 'act',
                          header: 'Actions',
                          render: (r) => (
                            <Button
                              size="sm"
                              variant="tertiary"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSelectedTeamMember(r);
                              }}
                            >
                              <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                              <span>Inspect</span>
                            </Button>
                          ),
                        },
                      ]}
                      rows={teamMembers}
                      rowKey={(r) => r.memberId}
                      status={orgTeamRes.status}
                      unavailableReason={orgTeamRes.unavailableReason}
                      errorMessage={orgTeamRes.errorMessage}
                      onRetry={() => void orgTeamRes.reload()}
                      onRowClick={setSelectedTeamMember}
                      renderCard={(r) => {
                        const inviteLabel =
                          r.invitationStatus ?? (r.status === 'Pending Invitation' ? 'Pending' : 'Accepted');
                        return (
                          <RecordCard
                            title={r.name}
                            subtitle={r.memberId}
                            badges={
                              <>
                                <StatusBadge tone={roleTone(r.role)} label={r.role} />
                                <StatusBadge tone={resolveStatusTone(r.status, 'team')} label={r.status} />
                              </>
                            }
                            fields={[
                              { label: 'Email', value: r.email },
                              { label: 'Contact', value: r.phoneMasked, tabular: true },
                              { label: 'Assigned Scope', value: r.scope ?? `${formatNumber(r.assignedEvents)} event(s)`, fullWidth: true },
                              { label: 'Invitation Status', value: <StatusBadge tone={resolveStatusTone(inviteLabel, 'team')} label={inviteLabel} /> },
                              { label: 'Date Added', value: r.createdDate, tabular: true },
                            ]}
                            footerMeta={`${formatNumber(r.assignedEvents)} assigned event(s)`}
                            onClick={() => setSelectedTeamMember(r)}
                            actions={
                              <Button size="sm" variant="tertiary" onClick={() => setSelectedTeamMember(r)}>
                                <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                                <span>Inspect</span>
                              </Button>
                            }
                          />
                        );
                      }}
                    />
                  </section>
                </div>
              );
            })()}

            {detailTab === 'bookings' && (
              <section className="tw-card">
                <h2 className="type-headline">Organization Bookings</h2>
                <DataTable
                  viewId="organizations.detail.bookings"
                  cardColumns={2}
                  columns={[
                    { key: 'ref', header: 'Booking Ref', sortValue: (r) => r.bookingRef, render: (r) => <span className="mono">{r.bookingRef}</span> },
                    { key: 'cust', header: 'Customer', render: (r) => r.customerMasked },
                    { key: 'evt', header: 'Event', render: (r) => r.eventTitle },
                    { key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty) },
                    { key: 'amt', header: 'Amount', align: 'right', sortValue: (r) => r.amount, render: (r) => (canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••') },
                    { key: 'pay', header: 'Payment', render: (r) => <StatusBadge tone={resolveStatusTone(r.paymentStatus, 'payment')} label={r.paymentStatus} /> },
                    { key: 'st', header: 'Status', render: (r) => <StatusBadge tone={resolveStatusTone(r.bookingStatus, 'booking')} label={r.bookingStatus} /> },
                  ]}
                  rows={orgBookingsRes.data?.items ?? []}
                  rowKey={(r) => r.bookingRef}
                  status={orgBookingsRes.status}
                  unavailableReason={orgBookingsRes.unavailableReason}
                  onRowClick={(r) => navigate(`/bookings/${r.bookingRef}`)}
                  renderCard={(r) => (
                    <RecordCard
                      title={r.bookingRef}
                      subtitle={r.eventTitle}
                      badges={
                        <>
                          <StatusBadge tone={resolveStatusTone(r.paymentStatus, 'payment')} label={r.paymentStatus} />
                          <StatusBadge tone={resolveStatusTone(r.bookingStatus, 'booking')} label={r.bookingStatus} />
                        </>
                      }
                      fields={[
                        { label: 'Customer', value: r.customerMasked },
                        { label: 'Tickets', value: formatNumber(r.qty), tabular: true },
                        { label: 'Amount', value: canSeeMoney ? formatCurrency(r.amount, r.currency) : '••••', tabular: true },
                        { label: 'Booking Date', value: r.date, tabular: true },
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
            )}

            {detailTab === 'activity' && (
              <section className="tw-card">
                <h2 className="type-headline">Organization Activity &amp; Audit History</h2>
                <Timeline entries={orgActivityRes.data?.items ?? []} />
              </section>
            )}

            {detailTab === 'configuration' && (
              <section className="tw-card">
                <h2 className="type-headline">Collection &amp; Financial Rule Configuration</h2>
                <div className="metric-strip-grid">
                  <div className="mini-stat"><span className="type-footnote">Collection Model</span><strong>{selectedOrg.collectionModel === 'platform' ? 'Platform Collection (Model A)' : 'Organizer Collection (Model B)'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Provider Ref</span><strong className="mono">{selectedOrg.providerRefMasked ?? '—'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Commission Rule</span><strong>{selectedOrg.commissionSettingLabel ?? 'Not configured'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Service Fee Rule</span><strong>{selectedOrg.serviceFeeLabel ?? 'Not configured'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Tax Rule</span><strong>{selectedOrg.taxSettingLabel ?? 'Not configured'}</strong></div>
                  <div className="mini-stat"><span className="type-footnote">Effective From</span><strong>{selectedOrg.effectiveFrom ?? '—'}</strong></div>
                </div>
              </section>
            )}
          </>
        )}

        <DetailDrawer open={editOpen} title="Edit Organization Details & Model" onClose={() => setEditOpen(false)}>
          <form onSubmit={submitEditValidation} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <FormField id="org-contact" label="Contact Person" required>
              <TextField
                id="org-contact"
                required
                value={editForm.contactPerson}
                onChange={(contactPerson) => setEditForm({ ...editForm, contactPerson })}
              />
            </FormField>
            <FormField id="org-email" label="Contact Email" required error={formError || undefined}>
              <TextField
                id="org-email"
                type="email"
                required
                error={Boolean(formError)}
                value={editForm.email}
                onChange={(email) => setEditForm({ ...editForm, email })}
              />
            </FormField>
            {canManage && (
              <FormField id="org-model" label="Default Collection Model" hint="Applies to new events without rewriting historical transactions.">
                <RadioGroup<'platform' | 'organizer'>
                  id="org-model"
                  value={editForm.collectionModel}
                  onChange={(collectionModel) => setEditForm({ ...editForm, collectionModel })}
                  options={[
                    { value: 'platform', label: 'Platform Collection (Model A)' },
                    { value: 'organizer', label: 'Organizer Collection (Model B)' },
                  ]}
                />
              </FormField>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="tertiary" onClick={() => setEditOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Save Configuration</Button>
            </div>
          </form>
        </DetailDrawer>

        <ConfirmDialog
          open={confirmOpen}
          title="Confirm Organization Configuration Change"
          description="Updating organization collection configuration creates a new version from the effective date and preserves historical transaction classification."
          confirmLabel="Apply Change"
          onConfirm={() => void confirmUpdateOrg()}
          onCancel={() => setConfirmOpen(false)}
        />

        <DetailDrawer
          open={Boolean(selectedTeamMember)}
          title={selectedTeamMember?.name ?? 'Team Member'}
          subtitle={selectedTeamMember ? `${selectedOrg?.name ?? selectedOrgRef} · Organization Member` : undefined}
          onClose={() => setSelectedTeamMember(null)}
        >
          {selectedTeamMember && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="mini-stat"><span className="type-footnote">Member Reference</span><strong className="mono">{selectedTeamMember.memberId}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Organization Role</span><StatusBadge tone={selectedTeamMember.role === 'Admin' ? 'info' : selectedTeamMember.role === 'Sub Admin' ? 'warning' : 'neutral'} label={selectedTeamMember.role} /></div>
              <div className="mini-stat"><span className="type-footnote">Email</span><strong>{selectedTeamMember.email}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Masked Contact</span><strong className="tabular">{selectedTeamMember.phoneMasked}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Assigned Events / Scope</span><strong>{selectedTeamMember.scope ?? `${formatNumber(selectedTeamMember.assignedEvents)} event(s)`}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Invitation Status</span><strong>{selectedTeamMember.invitationStatus ?? (selectedTeamMember.status === 'Pending Invitation' ? 'Pending' : 'Accepted')}</strong></div>
              <div className="mini-stat"><span className="type-footnote">Account Status</span><StatusBadge tone={resolveStatusTone(selectedTeamMember.status, 'team')} label={selectedTeamMember.status} /></div>
              <div className="mini-stat"><span className="type-footnote">Date Added</span><strong className="tabular">{selectedTeamMember.createdDate}</strong></div>
              <div className="tw-recessed type-footnote">
                Organization-level member permissions are scoped exclusively to {selectedOrg?.name ?? 'this organizer'} and never grant internal Ticketwale Super Admin access.
              </div>
            </div>
          )}
        </DetailDrawer>
      </div>
    );
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/dashboard' }, { label: 'Business' }, { label: 'Organizations' }]}
        title="Organizations"
        subtitle="Manage registered organizations, event activity, hybrid collection models, and financial balances."
        lastUpdated={res.lastUpdated}
        onRefresh={() => void res.reload()}
        primaryAction={
          canExport ? (
            <Button variant="primary" onClick={handleExport}>
              <Download size={15} strokeWidth={1.5} aria-hidden="true" />
              <span>Export Organizations</span>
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
          viewId="organizations.list"
          cardColumns={2}
          columns={columns}
          rows={filteredItems}
          rowKey={(r) => r.orgRef}
          status={res.status}
          unavailableReason={res.unavailableReason}
          errorMessage={res.errorMessage}
          onRetry={() => void res.reload()}
          onRefresh={() => void res.reload()}
          lastUpdated={res.lastUpdated}
          emptyTitle="No organizations found"
          emptyDescription="No registered organizations match the current search or filters."
          searchQuery={search}
          onSearchChange={setSearch}
          searchPlaceholder="Search organization name, reference, contact, email, phone, or city..."
          enableColumnChooser
          enablePagination
          onExport={canExport ? handleExport : undefined}
          onRowClick={(r) => navigate(`/organizations/${r.orgRef}`)}
          renderCard={(r) => (
            <RecordCard
              title={r.name}
              subtitle={`${r.orgRef} · ${r.city}, ${r.state}, ${r.country}`}
              leading={
                <div className="tw-avatar" aria-hidden="true">
                  {r.name.slice(0, 2).toUpperCase()}
                </div>
              }
              badges={
                <>
                  <StatusBadge
                    tone={resolveStatusTone(r.collectionModel, 'collectionModel')}
                    label={r.collectionModel === 'platform' ? 'Platform (A)' : 'Organizer (B)'}
                  />
                  <StatusBadge
                    tone={resolveStatusTone(r.accountStatus, 'organization')}
                    label={r.accountStatus}
                  />
                </>
              }
              fields={[
                { label: 'Contact Person', value: r.contactPerson },
                { label: 'Email', value: r.email },
                { label: 'Phone', value: r.phoneMasked, tabular: true },
                { label: 'Total / Active Events', value: `${formatNumber(r.totalEvents)} / ${formatNumber(r.activeEvents)}`, tabular: true },
                { label: 'Bookings', value: formatNumber(r.totalBookings), tabular: true },
                { label: 'Tickets Sold', value: formatNumber(r.ticketsSold), tabular: true },
                { label: 'GMV', value: !canSeeMoney ? '••••' : r.gmv !== null ? formatCurrency(r.gmv, r.currency, true) : '—', tabular: true },
                { label: 'Registered', value: r.registrationDate.slice(0, 10), tabular: true },
              ]}
              footerMeta={`Config: ${r.financialConfigStatus}`}
              onClick={() => navigate(`/organizations/${r.orgRef}`)}
              actions={
                <Button size="sm" variant="tertiary" onClick={() => navigate(`/organizations/${r.orgRef}`)}>
                  <Eye size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>View</span>
                </Button>
              }
            />
          )}
        />
      </section>
    </div>
  );
}
