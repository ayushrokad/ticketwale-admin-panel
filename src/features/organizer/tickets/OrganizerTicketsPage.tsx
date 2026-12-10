import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Plus, QrCode, RotateCcw } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { DetailDrawer } from '../../../components/ui/DetailDrawer';
import { ModuleFilterBar, type ModuleFilterField } from '../../../components/ui/ModuleFilterBar';
import { PageHeader } from '../../../components/ui/PageHeader';
import { RecordCard } from '../../../components/ui/RecordCard';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SubNavTabs } from '../../../components/ui/SubNavTabs';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../../../components/ui/SummaryKpiGrid';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { getOrganizerAllTickets } from '../../../services/organizer/analyticsApi';
import { getComplimentaryAllocations } from '../../../services/organizer/complimentaryApi';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import { getEventZones } from '../../../services/organizer/zoneApi';
import type {
  ComplimentaryAllocationRecord,
  EventZoneRecord,
  OrganizerTicketRecord,
} from '../../../types/organizer';
import { exportRowsToCsv } from '../../../utils/exportCsv';
import { formatCurrency, formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { OrganizerOrdersPage } from '../orders/OrganizerOrdersPage';

type OrganizerTicketsTab = 'inventory' | 'zones' | 'orders' | 'complimentary';
type LoadState = 'loading' | 'ready' | 'unavailable' | 'error';

interface ZoneAvailabilityRow extends EventZoneRecord {
  eventName: string;
  eventStatus: string;
  derivedStatus: string;
}

const TICKET_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'entryStatus',
    label: 'Entry status',
    type: 'select',
    options: [
      { value: 'valid', label: 'Valid' },
      { value: 'used', label: 'Used' },
      { value: 'cancelled', label: 'Cancelled' },
      { value: 'expired', label: 'Expired' },
    ],
  },
  {
    key: 'eventName',
    label: 'Event',
    type: 'text',
    placeholder: 'Event name',
  },
];

const ZONE_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'availabilityStatus',
    label: 'Availability',
    type: 'select',
    options: [
      { value: 'active', label: 'Active' },
      { value: 'low inventory', label: 'Low Inventory' },
      { value: 'sold_out', label: 'Sold Out' },
      { value: 'paused', label: 'Paused' },
    ],
  },
  {
    key: 'eventName',
    label: 'Event',
    type: 'text',
    placeholder: 'Event name',
  },
];

const COMP_FILTER_FIELDS: ModuleFilterField[] = [
  {
    key: 'status',
    label: 'Allocation status',
    type: 'select',
    options: [
      { value: 'assigned', label: 'Assigned' },
      { value: 'partially_returned', label: 'Partially Returned' },
      { value: 'returned', label: 'Returned' },
      { value: 'reverted', label: 'Reverted' },
    ],
  },
  {
    key: 'eventName',
    label: 'Event',
    type: 'text',
    placeholder: 'Event or recipient',
  },
];

function computeZoneAvailabilityStatus(zone: EventZoneRecord): string {
  if (zone.status === 'paused' || zone.status === 'inactive') return zone.status;
  if (zone.status === 'sold_out' || zone.availableTickets <= 0) return 'sold_out';
  const lowThreshold = Math.max(10, Math.round(zone.totalCapacity * 0.1));
  if (zone.availableTickets <= lowThreshold) return 'Low Inventory';
  return 'active';
}

export function OrganizerTicketsPage({
  baseUrlOverride,
  fetchImpl,
  forcedTab,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
  forcedTab?: 'complimentary';
}) {
  const { user, token, can } = useOrganizerAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const role = user?.role ?? 'sub_admin';
  const canViewTickets = !forcedTab && can('tickets');
  const canViewOrders = !forcedTab && can('orders');
  const canViewComplimentary = can('free_tickets');
  const canAllocate = role === 'organizer' || role === 'admin';

  const availableTabs = useMemo(() => {
    if (forcedTab === 'complimentary') {
      return [{ id: 'complimentary' as const, label: 'Free Tickets' }];
    }
    const list: Array<{ id: OrganizerTicketsTab; label: string }> = [];
    if (canViewTickets) {
      list.push({ id: 'inventory', label: 'Ticket Inventory' });
      list.push({ id: 'zones', label: 'Zone Availability' });
    }
    if (canViewOrders) {
      list.push({ id: 'orders', label: 'Orders' });
    }
    if (canViewComplimentary) {
      list.push({ id: 'complimentary', label: 'Complimentary Allocations' });
    }
    return list;
  }, [forcedTab, canViewTickets, canViewOrders, canViewComplimentary]);

  const requestedTab = searchParams.get('tab') as OrganizerTicketsTab | null;
  const activeTab: OrganizerTicketsTab = useMemo(() => {
    if (forcedTab) return forcedTab;
    if (requestedTab && availableTabs.some((t) => t.id === requestedTab)) {
      return requestedTab;
    }
    return availableTabs[0]?.id ?? 'inventory';
  }, [forcedTab, requestedTab, availableTabs]);

  function handleTabChange(nextTab: OrganizerTicketsTab) {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', nextTab);
      return next;
    }, { replace: true });
    setSearch('');
  }

  // Ticket Inventory state
  const [tickets, setTickets] = useState<OrganizerTicketRecord[]>([]);
  const [ticketStatus, setTicketStatus] = useState<LoadState>('loading');
  const [ticketError, setTicketError] = useState('');
  const [ticketUnauthorized, setTicketUnauthorized] = useState(false);
  const [ticketFilters, setTicketFilters] = useState<Record<string, string>>({});
  const [selectedTicket, setSelectedTicket] = useState<OrganizerTicketRecord | null>(null);

  // Zone Availability state
  const [zones, setZones] = useState<ZoneAvailabilityRow[]>([]);
  const [zoneStatus, setZoneStatus] = useState<LoadState>('loading');
  const [zoneError, setZoneError] = useState('');
  const [zoneUnauthorized, setZoneUnauthorized] = useState(false);
  const [zoneFilters, setZoneFilters] = useState<Record<string, string>>({});

  // Complimentary Allocations state
  const [allocations, setAllocations] = useState<ComplimentaryAllocationRecord[]>([]);
  const [compStatus, setCompStatus] = useState<LoadState>('loading');
  const [compError, setCompError] = useState('');
  const [compUnauthorized, setCompUnauthorized] = useState(false);
  const [compFilters, setCompFilters] = useState<Record<string, string>>({});
  const [selectedAllocation, setSelectedAllocation] = useState<ComplimentaryAllocationRecord | null>(null);

  const [search, setSearch] = useState('');
  const [lastUpdated, setLastUpdated] = useState('—');

  const stampUpdate = () => {
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
  };

  const loadTickets = useCallback(async () => {
    if (!canViewTickets) return;
    setTicketStatus('loading');
    setTicketError('');
    setTicketUnauthorized(false);
    const res = await getOrganizerAllTickets({ page: 1, limit: 100 }, { token, baseUrlOverride, fetchImpl });
    stampUpdate();
    if (!res.ok) {
      setTicketError(res.message);
      setTicketUnauthorized(Boolean(res.isUnauthorized));
      setTicketStatus(res.isUnavailable ? 'unavailable' : 'error');
      return;
    }
    setTickets(res.data?.data ?? res.data?.tickets ?? []);
    setTicketStatus('ready');
  }, [canViewTickets, token, baseUrlOverride, fetchImpl]);

  const loadZones = useCallback(async () => {
    if (!canViewTickets) return;
    setZoneStatus('loading');
    setZoneError('');
    setZoneUnauthorized(false);
    const evRes = await getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl });
    stampUpdate();
    if (!evRes.ok) {
      setZoneError(evRes.message);
      setZoneUnauthorized(Boolean(evRes.isUnauthorized));
      setZoneStatus(evRes.isUnavailable ? 'unavailable' : 'error');
      return;
    }
    const eventsList = Array.isArray(evRes.data?.data)
      ? evRes.data.data
      : Array.isArray(evRes.data?.events)
        ? evRes.data.events
        : [];
    const zoneResponses = await Promise.all(
      eventsList.map(async (ev) => {
        const res = await getEventZones(ev.id, { token, baseUrlOverride, fetchImpl });
        const list = res.ok ? res.data?.data ?? res.data?.zones ?? [] : [];
        return (Array.isArray(list) ? list : []).map((z) => ({
          ...z,
          eventName: ev.name,
          eventStatus: ev.status,
          derivedStatus: computeZoneAvailabilityStatus(z),
        }));
      })
    );
    setZones(zoneResponses.flat());
    setZoneStatus('ready');
  }, [canViewTickets, token, baseUrlOverride, fetchImpl]);

  const loadComplimentary = useCallback(async () => {
    if (!canViewComplimentary) return;
    setCompStatus('loading');
    setCompError('');
    setCompUnauthorized(false);
    const res = await getComplimentaryAllocations({ token, baseUrlOverride, fetchImpl });
    stampUpdate();
    if (!res.ok) {
      setCompUnauthorized(Boolean(res.isUnauthorized));
      const isMissingApi = res.status === 501 || res.status === 404 || res.isUnavailable;
      setCompError(
        isMissingApi
          ? 'Server-synchronized complimentary ticket endpoints (GET /organizer/complimentary, POST /organizer/complimentary/allocate, POST /organizer/complimentary/return/:id) are not deployed on this API environment.'
          : res.message
      );
      setCompStatus(isMissingApi ? 'unavailable' : 'error');
      return;
    }
    const list = res.data?.allocations ?? res.data?.data ?? [];
    setAllocations(Array.isArray(list) ? list : []);
    setCompStatus('ready');
  }, [canViewComplimentary, token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    if (activeTab === 'inventory') {
      void loadTickets();
    } else if (activeTab === 'zones') {
      void loadZones();
    } else if (activeTab === 'complimentary') {
      void loadComplimentary();
    }
  }, [activeTab, loadTickets, loadZones, loadComplimentary]);

  const handleRefreshActive = () => {
    if (activeTab === 'inventory') void loadTickets();
    else if (activeTab === 'zones') void loadZones();
    else void loadComplimentary();
  };

  const activeRefreshing =
    (activeTab === 'inventory' && ticketStatus === 'loading') ||
    (activeTab === 'zones' && zoneStatus === 'loading') ||
    (activeTab === 'complimentary' && compStatus === 'loading');

  // Filtered Ticket Inventory
  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    const st = (ticketFilters.entryStatus ?? '').trim().toLowerCase();
    const evQ = (ticketFilters.eventName ?? '').trim().toLowerCase();
    return tickets.filter((t) => {
      if (st && t.entryStatus.toLowerCase() !== st) return false;
      if (evQ && !t.eventName.toLowerCase().includes(evQ)) return false;
      if (q) {
        const hay = `${t.ticketNumber} ${t.eventName} ${t.zoneName} ${t.holderName} ${t.bookingRef}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [tickets, search, ticketFilters]);

  // Filtered Zones
  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase();
    const st = (zoneFilters.availabilityStatus ?? '').trim().toLowerCase();
    const evQ = (zoneFilters.eventName ?? '').trim().toLowerCase();
    return zones.filter((z) => {
      if (st && z.derivedStatus.toLowerCase() !== st) return false;
      if (evQ && !z.eventName.toLowerCase().includes(evQ)) return false;
      if (q) {
        const hay = `${z.eventName} ${z.name} ${z.categories.map((c) => c.name).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [zones, search, zoneFilters]);

  // Scoped Complimentary Records
  const roleScopedAllocations = useMemo(() => {
    if (role !== 'sub_admin') return allocations;
    const myEmail = (user?.email ?? '').trim().toLowerCase();
    return allocations.filter((r) => r.recipientEmail.trim().toLowerCase() === myEmail);
  }, [allocations, role, user?.email]);

  const filteredAllocations = useMemo(() => {
    const q = search.trim().toLowerCase();
    const st = (compFilters.status ?? '').trim().toLowerCase();
    const evQ = (compFilters.eventName ?? '').trim().toLowerCase();
    return roleScopedAllocations.filter((r) => {
      if (st && r.status.toLowerCase() !== st) return false;
      if (evQ && !`${r.eventName} ${r.recipientName} ${r.recipientEmail}`.toLowerCase().includes(evQ)) return false;
      if (q) {
        const hay = `${r.eventName} ${r.zoneName} ${r.categoryName ?? ''} ${r.recipientName} ${r.recipientEmail}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [roleScopedAllocations, compFilters, search]);

  // Tab KPIs
  const ticketSummaryMetrics: SimpleKpiMetric[] = useMemo(() => {
    const valid = tickets.filter((t) => t.entryStatus === 'valid').length;
    const used = tickets.filter((t) => t.entryStatus === 'used').length;
    const cancelled = tickets.filter((t) => t.entryStatus === 'cancelled' || t.entryStatus === 'expired').length;
    const mStatus = ticketStatus === 'ready' ? 'ready' : ticketStatus === 'error' ? 'error' : 'unavailable';
    return [
      { id: 'org-tkt-total', label: 'Total Issued', value: ticketStatus === 'ready' ? formatNumber(tickets.length) : null, status: mStatus, sublabel: 'Loaded organization tickets' },
      { id: 'org-tkt-valid', label: 'Valid / Unscanned', value: ticketStatus === 'ready' ? formatNumber(valid) : null, status: mStatus, sublabel: 'Ready for gate entry' },
      { id: 'org-tkt-used', label: 'Checked In', value: ticketStatus === 'ready' ? formatNumber(used) : null, status: mStatus, sublabel: 'Authoritatively scanned' },
      { id: 'org-tkt-void', label: 'Cancelled / Expired', value: ticketStatus === 'ready' ? formatNumber(cancelled) : null, status: mStatus, sublabel: 'Non-entry statuses' },
    ];
  }, [tickets, ticketStatus]);

  const zoneSummaryMetrics: SimpleKpiMetric[] = useMemo(() => {
    const cap = zones.reduce((acc, z) => acc + z.totalCapacity, 0);
    const avail = zones.reduce((acc, z) => acc + z.availableTickets, 0);
    const atRisk = zones.filter((z) => z.derivedStatus === 'Low Inventory' || z.derivedStatus === 'sold_out').length;
    const mStatus = zoneStatus === 'ready' ? 'ready' : zoneStatus === 'error' ? 'error' : 'unavailable';
    return [
      { id: 'org-zn-count', label: 'Configured Zones', value: zoneStatus === 'ready' ? formatNumber(zones.length) : null, status: mStatus, sublabel: 'Across active events' },
      { id: 'org-zn-cap', label: 'Total Capacity', value: zoneStatus === 'ready' ? formatNumber(cap) : null, status: mStatus, sublabel: 'Configured gate inventory' },
      { id: 'org-zn-avail', label: 'Remaining Inventory', value: zoneStatus === 'ready' ? formatNumber(avail) : null, status: mStatus, sublabel: 'Available for sale or release' },
      { id: 'org-zn-low', label: 'Low / Sold Out', value: zoneStatus === 'ready' ? formatNumber(atRisk) : null, status: mStatus, sublabel: 'Zones needing attention' },
    ];
  }, [zones, zoneStatus]);

  const compSummaryMetrics: SimpleKpiMetric[] = useMemo(() => {
    const totalAllocated = roleScopedAllocations.reduce((acc, r) => acc + r.quantity, 0);
    const activeBalance = roleScopedAllocations.reduce((acc, r) => acc + Math.max(0, r.quantity - r.returnedQuantity), 0);
    const todayIso = new Date().toISOString().slice(0, 10);
    const allocatedToday = roleScopedAllocations.filter((r) => (r.createdAt ?? '').slice(0, 10) === todayIso).length;
    const mStatus = compStatus === 'ready' ? 'ready' : compStatus === 'error' ? 'error' : 'unavailable';
    return [
      { id: 'comp-allocated', label: 'Total Complimentary Allocated', value: compStatus === 'ready' ? formatNumber(totalAllocated) : null, status: mStatus, sublabel: 'Passes issued via backend' },
      { id: 'comp-balance', label: 'Remaining Balance', value: compStatus === 'ready' ? formatNumber(activeBalance) : null, status: mStatus, sublabel: 'Currently active allocation balance' },
      { id: 'comp-records', label: 'Total Allocation Records', value: compStatus === 'ready' ? formatNumber(roleScopedAllocations.length) : null, status: mStatus, sublabel: role === 'sub_admin' ? 'Assigned to your account' : 'Tracked across events' },
      { id: 'comp-today', label: 'Allocated Today', value: compStatus === 'ready' ? formatNumber(allocatedToday) : null, status: mStatus, sublabel: 'Logged on current UTC date' },
    ];
  }, [roleScopedAllocations, compStatus, role]);

  const ticketColumns: TableColumn<OrganizerTicketRecord>[] = [
    {
      key: 'ticketNumber',
      header: 'Ticket #',
      minWidth: 165,
      sortValue: (t) => t.ticketNumber,
      render: (t) => (
        <div>
          <div className="tw-cell-primary mono">{t.ticketNumber}</div>
          <div className="tw-cell-meta mono">{t.bookingRef}</div>
        </div>
      ),
    },
    {
      key: 'event',
      header: 'Event & Zone',
      minWidth: 210,
      sortValue: (t) => t.eventName,
      render: (t) => (
        <div>
          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{t.eventName}</div>
          <div className="tw-cell-meta">{t.zoneName} · {t.categoryName}</div>
        </div>
      ),
    },
    {
      key: 'holder',
      header: 'Attendee',
      minWidth: 150,
      sortValue: (t) => t.holderName,
      render: (t) => <span style={{ fontWeight: 500 }}>{t.holderName}</span>,
    },
    {
      key: 'status',
      header: 'Entry Status',
      sortValue: (t) => t.entryStatus,
      render: (t) => <StatusBadge {...resolveModuleStatus('ticket', t.entryStatus)} />,
    },
    {
      key: 'price',
      header: 'Price',
      align: 'right',
      sortValue: (t) => t.price,
      render: (t) => <span className="tabular tw-cell-nowrap">{formatCurrency(t.price, 'INR')}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (t) => (
        <Button
          size="sm"
          variant="tertiary"
          onClick={(e) => {
            e.stopPropagation();
            setSelectedTicket(t);
          }}
        >
          <Eye size={14} strokeWidth={1.5} aria-hidden="true" /> Details
        </Button>
      ),
    },
  ];

  const zoneColumns: TableColumn<ZoneAvailabilityRow>[] = [
    {
      key: 'zone',
      header: 'Event & Zone',
      minWidth: 220,
      sortValue: (z) => `${z.eventName} ${z.name}`,
      render: (z) => (
        <div>
          <div className="tw-cell-primary">{z.name}</div>
          <div className="tw-cell-meta">{z.eventName}</div>
        </div>
      ),
    },
    {
      key: 'categories',
      header: 'Categories',
      minWidth: 160,
      render: (z) => (
        <div>
          <span style={{ fontWeight: 500 }}>{z.categories.length} tier(s)</span>
          {z.categories.length > 0 && (
            <div className="tw-cell-meta">{z.categories.slice(0, 2).map((c) => c.name).join(', ')}</div>
          )}
        </div>
      ),
    },
    {
      key: 'cap',
      header: 'Capacity / Sold',
      align: 'right',
      sortValue: (z) => z.ticketsSold,
      render: (z) => (
        <span className="tabular tw-cell-nowrap">
          {formatNumber(z.ticketsSold)} / {formatNumber(z.totalCapacity)}
        </span>
      ),
    },
    {
      key: 'hold',
      header: 'On Hold',
      align: 'right',
      sortValue: (z) => z.ticketsOnHold,
      render: (z) => <span className="tabular tw-cell-nowrap">{formatNumber(z.ticketsOnHold)}</span>,
    },
    {
      key: 'available',
      header: 'Available',
      align: 'right',
      sortValue: (z) => z.availableTickets,
      render: (z) => <span className="tabular tw-cell-nowrap">{formatNumber(z.availableTickets)}</span>,
    },
    {
      key: 'status',
      header: 'Availability',
      sortValue: (z) => z.derivedStatus,
      render: (z) => <StatusBadge {...resolveModuleStatus('ticket', z.derivedStatus)} />,
    },
  ];

  const compColumns: TableColumn<ComplimentaryAllocationRecord>[] = [
    {
      key: 'event',
      header: 'Event & Zone',
      minWidth: 220,
      sortValue: (r) => r.eventName,
      render: (r) => (
        <div>
          <div className="tw-cell-primary">{r.eventName}</div>
          <div className="tw-cell-meta">
            {r.zoneName}
            {r.categoryName ? ` · ${r.categoryName}` : ''}
          </div>
        </div>
      ),
    },
    {
      key: 'recipient',
      header: 'Recipient',
      minWidth: 200,
      sortValue: (r) => r.recipientName,
      render: (r) => (
        <div>
          <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{r.recipientName}</div>
          <div className="tw-cell-meta">{r.recipientEmail}</div>
        </div>
      ),
    },
    {
      key: 'qty',
      header: 'Remaining / Issued',
      align: 'right',
      sortValue: (r) => r.quantity - r.returnedQuantity,
      render: (r) => (
        <span className="tabular tw-cell-nowrap">
          {formatNumber(Math.max(0, r.quantity - r.returnedQuantity))} / {formatNumber(r.quantity)}
        </span>
      ),
    },
    {
      key: 'date',
      header: 'Allocated',
      minWidth: 140,
      sortValue: (r) => r.createdAt ?? '',
      render: (r) => (
        <div>
          <div className="tabular" style={{ fontWeight: 500 }}>{r.createdAt ? r.createdAt.slice(0, 10) : '—'}</div>
          {r.allocatedBy && <div className="tw-cell-meta">{r.allocatedBy}</div>}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      sortValue: (r) => r.status,
      render: (r) => <StatusBadge {...resolveModuleStatus('ticket', r.status)} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (r) => {
        const remaining = r.quantity - r.returnedQuantity;
        return (
          <div style={{ display: 'inline-flex', gap: 'var(--space-1)', alignItems: 'center' }}>
            {remaining > 0 ? (
              <Button
                size="sm"
                variant="tertiary"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/organizer/tickets/allocations/${r.id}/edit`);
                }}
              >
                <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>{role === 'organizer' ? 'Manage / Revert' : 'Return Balance'}</span>
              </Button>
            ) : (
              <span className="type-caption" style={{ color: 'var(--text-tertiary)' }}>Settled</span>
            )}
          </div>
        );
      },
    },
  ];

  const pageTitle =
    forcedTab === 'complimentary'
      ? 'Free Tickets'
      : role === 'sub_admin'
        ? 'Complimentary Allocations'
        : 'Tickets';
  const pageSubtitle =
    forcedTab === 'complimentary' || role === 'sub_admin'
      ? 'Server-synchronized complimentary pass allocations, remaining balances, and return tracking.'
      : 'Issued tickets, real-time zone availability, orders, and complimentary pass allocations.';

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Ticketwale Operations', to: '/organizer/dashboard' },
          { label: pageTitle },
        ]}
        title={pageTitle}
        subtitle={pageSubtitle}
        lastUpdated={lastUpdated}
        onRefresh={activeTab !== 'orders' ? handleRefreshActive : undefined}
        refreshing={activeRefreshing}
        secondaryActions={
          can('scanner') && !forcedTab ? (
            <Link to="/organizer/scanner" style={{ textDecoration: 'none' }}>
              <Button variant="secondary">
                <QrCode size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Open Gate Scanner</span>
              </Button>
            </Link>
          ) : undefined
        }
        primaryAction={
          activeTab === 'complimentary' && canAllocate && compStatus !== 'unavailable' ? (
            <Link to="/organizer/tickets/allocations/create" style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.5} aria-hidden="true" />
                <span>Assign Free Tickets</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      {availableTabs.length > 1 && (
        <SubNavTabs
          tabs={availableTabs}
          activeTab={activeTab}
          onChange={(id) => handleTabChange(id as OrganizerTicketsTab)}
          ariaLabel="Tickets & Inventory views"
        />
      )}

      {activeTab === 'inventory' && (
        <>
          <SummaryKpiGrid metrics={ticketSummaryMetrics} />
          <ModuleFilterBar
            fields={TICKET_FILTER_FIELDS}
            values={ticketFilters}
            onChange={(k, v) => setTicketFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => {
              setTicketFilters({});
              setSearch('');
            }}
          />

          {ticketStatus === 'error' && ticketUnauthorized ? (
            <OrganizerStatusAlert
              status="error"
              title="Unable to Load Tickets"
              message={ticketError}
              isUnauthorized={ticketUnauthorized}
              onRetry={() => void loadTickets()}
            />
          ) : (
            <section className="tw-card">
              {ticketStatus === 'loading' ? (
                <LoadingSkeleton lines={5} />
              ) : (
                <DataTable
                  viewId="organizer.tickets"
                  cardColumns={2}
                  columns={ticketColumns}
                  rows={filteredTickets}
                  rowKey={(t) => t.ticketNumber}
                  status={ticketStatus === 'ready' ? (filteredTickets.length === 0 ? 'empty' : 'ready') : ticketStatus}
                  unavailableReason={ticketError}
                  errorMessage={ticketError}
                  onRetry={() => void loadTickets()}
                  onRefresh={() => void loadTickets()}
                  lastUpdated={lastUpdated}
                  enableColumnChooser
                  enablePagination
                  initialPageSize={10}
                  searchQuery={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search ticket #, holder, booking ref, or event..."
                  onExport={
                    filteredTickets.length > 0
                      ? () =>
                          exportRowsToCsv(
                            'ticketwale-organizer-tickets.csv',
                            ['Ticket Number', 'Event', 'Zone', 'Category', 'Holder', 'Booking Ref', 'Status', 'Price'],
                            filteredTickets.map((t) => [
                              t.ticketNumber,
                              t.eventName,
                              t.zoneName,
                              t.categoryName,
                              t.holderName,
                              t.bookingRef,
                              t.entryStatus,
                              String(t.price),
                            ])
                          )
                      : undefined
                  }
                  emptyTitle="No matching tickets"
                  emptyDescription="No issued tickets matched your search or filter selection."
                  onRowClick={(t) => setSelectedTicket(t)}
                  renderCard={(t) => {
                    const badge = resolveModuleStatus('ticket', t.entryStatus);
                    return (
                      <RecordCard
                        title={t.ticketNumber}
                        subtitle={`${t.eventName} · ${t.zoneName}`}
                        badges={<StatusBadge tone={badge.tone} label={badge.label} />}
                        fields={[
                          { label: 'Category', value: t.categoryName },
                          { label: 'Attendee', value: t.holderName },
                          { label: 'Booking Ref', value: t.bookingRef, mono: true },
                          { label: 'Price', value: formatCurrency(t.price, 'INR'), tabular: true },
                        ]}
                        onClick={() => setSelectedTicket(t)}
                        actions={
                          <Button size="sm" variant="tertiary" onClick={() => setSelectedTicket(t)}>
                            <Eye size={14} strokeWidth={1.5} aria-hidden="true" /> Details
                          </Button>
                        }
                      />
                    );
                  }}
                />
              )}
            </section>
          )}
        </>
      )}

      {activeTab === 'zones' && (
        <>
          <SummaryKpiGrid metrics={zoneSummaryMetrics} />
          <ModuleFilterBar
            fields={ZONE_FILTER_FIELDS}
            values={zoneFilters}
            onChange={(k, v) => setZoneFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => {
              setZoneFilters({});
              setSearch('');
            }}
          />

          {(zoneStatus === 'error' || zoneStatus === 'unavailable') ? (
            <OrganizerStatusAlert
              status={zoneStatus}
              title="Unable to Load Zone Availability"
              unavailableTitle="Zone Inventory Unavailable"
              message={zoneError}
              isUnauthorized={zoneUnauthorized}
              onRetry={() => void loadZones()}
            />
          ) : (
            <section className="tw-card">
              {zoneStatus === 'loading' ? (
                <LoadingSkeleton lines={5} />
              ) : (
                <DataTable
                  viewId="organizer.ticket-zones"
                  cardColumns={2}
                  columns={zoneColumns}
                  rows={filteredZones}
                  rowKey={(z) => `${z.eventId}:${z.id}`}
                  status={filteredZones.length === 0 ? 'empty' : 'ready'}
                  onRefresh={() => void loadZones()}
                  lastUpdated={lastUpdated}
                  enableColumnChooser
                  enablePagination
                  initialPageSize={10}
                  searchQuery={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search zone, event, or ticket category..."
                  onExport={
                    filteredZones.length > 0
                      ? () =>
                          exportRowsToCsv(
                            'ticketwale-zone-availability.csv',
                            ['Event', 'Zone', 'Capacity', 'Sold', 'On Hold', 'Available', 'Status'],
                            filteredZones.map((z) => [
                              z.eventName,
                              z.name,
                              String(z.totalCapacity),
                              String(z.ticketsSold),
                              String(z.ticketsOnHold),
                              String(z.availableTickets),
                              z.derivedStatus,
                            ])
                          )
                      : undefined
                  }
                  emptyTitle="No zone availability records"
                  emptyDescription="Create an event and add zones to monitor zone-level capacity and available passes."
                  renderCard={(z) => (
                    <RecordCard
                      title={z.name}
                      subtitle={z.eventName}
                      badges={<StatusBadge {...resolveModuleStatus('ticket', z.derivedStatus)} />}
                      fields={[
                        { label: 'Capacity / Sold', value: `${formatNumber(z.ticketsSold)} / ${formatNumber(z.totalCapacity)}`, tabular: true },
                        { label: 'Available', value: formatNumber(z.availableTickets), tabular: true },
                        { label: 'On Hold', value: formatNumber(z.ticketsOnHold), tabular: true },
                      ]}
                    />
                  )}
                />
              )}
            </section>
          )}
        </>
      )}

      {activeTab === 'orders' && <OrganizerOrdersPage embedded />}

      {activeTab === 'complimentary' && (
        <>
          <SummaryKpiGrid metrics={compSummaryMetrics} />
          <ModuleFilterBar
            fields={COMP_FILTER_FIELDS}
            values={compFilters}
            onChange={(k, v) => setCompFilters((prev) => ({ ...prev, [k]: v }))}
            onReset={() => {
              setCompFilters({});
              setSearch('');
            }}
          />

          {(compStatus === 'error' || compStatus === 'unavailable') ? (
            <OrganizerStatusAlert
              status={compStatus}
              title="Unable to Load Complimentary Allocations"
              unavailableTitle="Complimentary Allocation Sync Pending Backend"
              message={compError}
              isUnauthorized={compUnauthorized}
              onRetry={() => void loadComplimentary()}
            />
          ) : (
            <section className="tw-card">
              {compStatus === 'loading' ? (
                <LoadingSkeleton lines={4} />
              ) : (
                <DataTable
                  viewId="organizer.complimentary"
                  cardColumns={2}
                  columns={compColumns}
                  rows={filteredAllocations}
                  rowKey={(r) => r.id}
                  status={filteredAllocations.length === 0 ? 'empty' : 'ready'}
                  onRefresh={() => void loadComplimentary()}
                  lastUpdated={lastUpdated}
                  enableColumnChooser
                  enablePagination
                  initialPageSize={10}
                  searchQuery={search}
                  onSearchChange={setSearch}
                  searchPlaceholder="Search event, zone, category, or recipient..."
                  onExport={
                    filteredAllocations.length > 0
                      ? () =>
                          exportRowsToCsv(
                            'ticketwale-complimentary-allocations.csv',
                            ['Event', 'Zone', 'Category', 'Recipient', 'Email', 'Issued', 'Returned', 'Status', 'Allocated Date'],
                            filteredAllocations.map((r) => [
                              r.eventName,
                              r.zoneName,
                              r.categoryName ?? '',
                              r.recipientName,
                              r.recipientEmail,
                              String(r.quantity),
                              String(r.returnedQuantity),
                              r.status,
                              r.createdAt ?? '',
                            ])
                          )
                      : undefined
                  }
                  emptyTitle="No complimentary allocations found"
                  emptyDescription={
                    canAllocate
                      ? 'Assign complimentary passes from available event zone inventory.'
                      : 'Complimentary passes assigned to your account will appear here.'
                  }
                  onRowClick={(r) => setSelectedAllocation(r)}
                  renderCard={(r) => {
                    const badge = resolveModuleStatus('ticket', r.status);
                    const remaining = Math.max(0, r.quantity - r.returnedQuantity);
                    return (
                      <RecordCard
                        title={`${r.eventName} · ${r.zoneName}`}
                        subtitle={`${r.recipientName} (${r.recipientEmail})`}
                        badges={<StatusBadge tone={badge.tone} label={badge.label} />}
                        fields={[
                          { label: 'Remaining', value: `${formatNumber(remaining)} / ${formatNumber(r.quantity)}`, tabular: true },
                          { label: 'Returned', value: formatNumber(r.returnedQuantity), tabular: true },
                          ...(r.categoryName ? [{ label: 'Category', value: r.categoryName }] : []),
                        ]}
                        onClick={() => setSelectedAllocation(r)}
                        actions={
                          remaining > 0 ? (
                            <Button
                              size="sm"
                              variant="tertiary"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/organizer/tickets/allocations/${r.id}/edit`);
                              }}
                            >
                              <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
                              <span>{role === 'organizer' ? 'Manage / Revert' : 'Return Balance'}</span>
                            </Button>
                          ) : undefined
                        }
                      />
                    );
                  }}
                />
              )}
            </section>
          )}
        </>
      )}

      <DetailDrawer
        open={Boolean(selectedTicket)}
        title={selectedTicket?.ticketNumber ?? 'Ticket Detail'}
        subtitle={selectedTicket?.eventName}
        onClose={() => setSelectedTicket(null)}
      >
        {selectedTicket && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }} className="type-body">
            <div><strong>Category:</strong> {selectedTicket.categoryName}</div>
            <div><strong>Zone:</strong> {selectedTicket.zoneName}</div>
            <div><strong>Holder:</strong> {selectedTicket.holderName}</div>
            <div><strong>Booking Ref:</strong> <span className="mono">{selectedTicket.bookingRef}</span></div>
            <div className="type-footnote" style={{ color: 'var(--text-tertiary)', marginTop: 'var(--space-2)' }}>
              Extended invoice/QR endpoint is pending backend confirmation.
            </div>
          </div>
        )}
      </DetailDrawer>

      <DetailDrawer
        open={Boolean(selectedAllocation)}
        title={selectedAllocation ? `${selectedAllocation.eventName} · ${selectedAllocation.zoneName}` : 'Allocation Detail'}
        subtitle={selectedAllocation ? `${selectedAllocation.recipientName} (${selectedAllocation.recipientEmail})` : undefined}
        onClose={() => setSelectedAllocation(null)}
        footer={
          selectedAllocation && selectedAllocation.quantity - selectedAllocation.returnedQuantity > 0 ? (
            <Button
              variant="primary"
              onClick={() => {
                const targetId = selectedAllocation.id;
                setSelectedAllocation(null);
                navigate(`/organizer/tickets/allocations/${targetId}/edit`);
              }}
            >
              <RotateCcw size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{role === 'organizer' ? 'Manage / Revert Balance' : 'Return Balance'}</span>
            </Button>
          ) : undefined
        }
      >
        {selectedAllocation && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }} className="type-body">
            <div>
              <strong>Status:</strong>{' '}
              <StatusBadge {...resolveModuleStatus('ticket', selectedAllocation.status)} />
            </div>
            <div><strong>Recipient Role:</strong> {ORGANIZER_ROLE_LABELS[selectedAllocation.recipientRole]}</div>
            {selectedAllocation.categoryName && (
              <div><strong>Category:</strong> {selectedAllocation.categoryName}</div>
            )}
            <div><strong>Issued Passes:</strong> {formatNumber(selectedAllocation.quantity)}</div>
            <div><strong>Returned:</strong> {formatNumber(selectedAllocation.returnedQuantity)}</div>
            <div>
              <strong>Remaining Balance:</strong>{' '}
              {formatNumber(Math.max(0, selectedAllocation.quantity - selectedAllocation.returnedQuantity))}
            </div>
            <div>
              <strong>Allocated Date:</strong>{' '}
              {selectedAllocation.createdAt ? selectedAllocation.createdAt.slice(0, 10) : '—'}
            </div>
            {selectedAllocation.allocatedBy && (
              <div><strong>Allocated By:</strong> {selectedAllocation.allocatedBy}</div>
            )}
            {selectedAllocation.notes && (
              <div><strong>Notes:</strong> {selectedAllocation.notes}</div>
            )}
          </div>
        )}
      </DetailDrawer>
    </div>
  );
}
