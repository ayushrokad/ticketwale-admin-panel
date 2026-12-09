import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  ExternalLink,
  IndianRupee,
  LogOut,
  MapPin,
  Plus,
  QrCode,
  Ticket,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { MotionCard } from '../../../components/motion';
import { Button } from '../../../components/ui/Button';
import { DataTable, type TableColumn } from '../../../components/ui/DataTable';
import { PageHeader } from '../../../components/ui/PageHeader';
import { ErrorState, LoadingSkeleton, UnavailableState } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SearchField, SegmentedControl } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import { getOrganizerOrganization } from '../../../services/organizer/organizationApi';
import { organizerRequest } from '../../../services/organizer/organizerApiClient';
import type {
  OrganizationProfile,
  OrganizerDashboardMetrics,
  OrganizerEventRecord,
} from '../../../types/organizer';
import { formatCurrency, formatDateShort, formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';

type DashEventFilter = 'all' | 'published' | 'draft';

function formatEventDates(startDate?: string, endDate?: string): string {
  const s = formatDateShort(startDate);
  const e = formatDateShort(endDate);
  if (!startDate) return '—';
  if (!endDate || s === e) return s;
  return `${s} – ${e}`;
}

export function OrganizerDashboardPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, token, can, logout } = useOrganizerAuth();
  const navigate = useNavigate();

  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [lastUpdated, setLastUpdated] = useState('—');
  const [metrics, setMetrics] = useState<OrganizerDashboardMetrics | null>(null);
  const [events, setEvents] = useState<OrganizerEventRecord[]>([]);
  const [orgNeedsSetup, setOrgNeedsSetup] = useState(false);

  const [eventSearch, setEventSearch] = useState('');
  const [eventFilter, setEventFilter] = useState<DashEventFilter>('all');

  const isDemoMode = Boolean(token?.startsWith('dev-local-'));

  const loadDashboard = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    setIsUnauthorized(false);

    const [dashRes, eventsRes, orgRes] = await Promise.all([
      organizerRequest<Record<string, unknown>>(
        '/organizer/dashboard',
        { method: 'GET' },
        { token, baseUrlOverride, fetchImpl }
      ),
      can('events')
        ? getOrganizerEvents({ limit: 50 }, { token, baseUrlOverride, fetchImpl })
        : Promise.resolve(null),
      can('organization_setup')
        ? getOrganizerOrganization({ token, baseUrlOverride, fetchImpl })
        : Promise.resolve(null),
    ]);

    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );

    if (!dashRes.ok) {
      setIsUnauthorized(Boolean(dashRes.isUnauthorized));
      setErrorMessage(dashRes.message);
      setStatus(dashRes.isUnavailable ? 'unavailable' : 'error');
      return;
    }

    const raw =
      dashRes.data?.data && typeof dashRes.data.data === 'object'
        ? (dashRes.data.data as Record<string, unknown>)
        : dashRes.data ?? {};

    setMetrics({
      revenue: Number(raw.revenue ?? raw.totalRevenue ?? 0),
      ticketsSold: Number(raw.ticketsSold ?? raw.totalTicketsSold ?? 0),
      activeEvents: Number(raw.activeEvents ?? 0),
      todaysCheckIns: Number(raw.todaysCheckIns ?? raw.todayCheckIns ?? 0),
      organizationName: raw.organizationName ? String(raw.organizationName) : undefined,
    });

    if (eventsRes && eventsRes.ok) {
      const evList = eventsRes.data?.data ?? eventsRes.data?.events ?? [];
      setEvents(Array.isArray(evList) ? evList : []);
    } else {
      setEvents([]);
    }

    if (orgRes && orgRes.ok) {
      const org = orgRes.data?.data ?? orgRes.data?.organization ?? null;
      setOrgNeedsSetup(!org || !(org as OrganizationProfile).name);
    } else {
      setOrgNeedsSetup(false);
    }

    setStatus('ready');
  }, [token, baseUrlOverride, fetchImpl, can]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  const roleLabel = user ? ORGANIZER_ROLE_LABELS[user.role] : 'Organizer';

  const kpiCards = useMemo(
    () => [
      {
        id: 'org-kpi-revenue',
        label: 'REVENUE',
        value: metrics ? `₹${metrics.revenue.toLocaleString('en-IN')}` : '—',
        icon: <IndianRupee size={15} strokeWidth={1.75} aria-hidden="true" />,
      },
      {
        id: 'org-kpi-sold',
        label: 'TICKETS SOLD',
        value: metrics ? formatNumber(metrics.ticketsSold) : '—',
        icon: <Ticket size={15} strokeWidth={1.75} aria-hidden="true" />,
      },
      {
        id: 'org-kpi-active',
        label: 'ACTIVE EVENTS',
        value: metrics ? formatNumber(metrics.activeEvents) : '—',
        icon: <Calendar size={15} strokeWidth={1.75} aria-hidden="true" />,
      },
      {
        id: 'org-kpi-checkins',
        label: "TODAY'S CHECK-INS",
        value: metrics ? formatNumber(metrics.todaysCheckIns) : '—',
        icon: <QrCode size={15} strokeWidth={1.75} aria-hidden="true" />,
      },
    ],
    [metrics]
  );

  const eventCounts = useMemo(() => {
    const published = events.filter(
      (ev) => ev.isPublic || ['published', 'ongoing', 'upcoming'].includes(ev.status.toLowerCase())
    ).length;
    const draft = events.filter((ev) => !ev.isPublic && ev.status.toLowerCase() === 'draft').length;
    return { all: events.length, published, draft };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = eventSearch.trim().toLowerCase();
    return events.filter((ev) => {
      const isPub =
        ev.isPublic || ['published', 'ongoing', 'upcoming'].includes(ev.status.toLowerCase());
      const isDraft = !ev.isPublic && ev.status.toLowerCase() === 'draft';
      if (eventFilter === 'published' && !isPub) return false;
      if (eventFilter === 'draft' && !isDraft) return false;
      if (q) {
        const hay = `${ev.name} ${ev.category} ${ev.venueName} ${ev.city ?? ''} ${ev.state ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, eventFilter, eventSearch]);

  const eventColumns: TableColumn<OrganizerEventRecord>[] = [
    {
      key: 'name',
      header: 'Event name',
      minWidth: 210,
      sortValue: (ev) => ev.name,
      render: (ev) => (
        <div>
          <div className="tw-cell-primary">{ev.name}</div>
          <div className="tw-cell-meta">{ev.venueName}</div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'CATEGORY',
      minWidth: 110,
      sortValue: (ev) => ev.category,
      render: (ev) => <span className="tw-event-cat-pill">{ev.category}</span>,
    },
    {
      key: 'dates',
      header: 'Event dates',
      minWidth: 185,
      sortValue: (ev) => ev.startDate,
      render: (ev) => (
        <span className="tabular tw-cell-nowrap" style={{ color: 'var(--text-secondary)' }}>
          {formatEventDates(ev.startDate, ev.endDate)}
        </span>
      ),
    },
    {
      key: 'location',
      header: 'LOCATION',
      minWidth: 175,
      sortValue: (ev) => ev.city ?? ev.venueName,
      render: (ev) => (
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, color: 'var(--text-secondary)' }}>
          <MapPin size={13} strokeWidth={1.6} aria-hidden="true" />
          <span>{[ev.city, ev.state].filter(Boolean).join(', ') || ev.venueName}</span>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'STATUS',
      sortValue: (ev) => ev.status,
      render: (ev) => <StatusBadge {...resolveModuleStatus('event', ev.status)} />,
    },
    {
      key: 'zones',
      header: 'Zones',
      align: 'right',
      sortValue: (ev) => ev.zoneCount ?? 0,
      render: (ev) => <span className="tabular">{formatNumber(ev.zoneCount ?? 0)}</span>,
    },
    {
      key: 'sales',
      header: 'Sales summary',
      align: 'right',
      sortValue: (ev) => ev.ticketsSold ?? 0,
      render: (ev) => (
        <div>
          <div className="tabular" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
            {formatCurrency(ev.revenue ?? 0, 'INR', true)}
          </div>
          <div className="tw-cell-meta" style={{ justifyContent: 'flex-end' }}>
            {formatNumber(ev.ticketsSold ?? 0)} tickets
          </div>
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'ACTIONS',
      align: 'right',
      render: (ev) => (
        <Button
          size="sm"
          variant="secondary"
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/organizer/events/${ev.id}`);
          }}
        >
          <span>View event</span>
          <ExternalLink size={12} strokeWidth={1.6} aria-hidden="true" />
        </Button>
      ),
    },
  ];

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Ticketwale Operations', to: '/organizer/dashboard' },
          { label: 'Dashboard' },
        ]}
        title="Dashboard"
        subtitle="Manage your organization, events and ticket operations."
        lastUpdated={lastUpdated}
        onRefresh={() => void loadDashboard()}
        refreshing={status === 'loading'}
        primaryAction={
          can('create_event') ? (
            <Link to="/organizer/events/create" style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Create New Event</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      {status === 'ready' && orgNeedsSetup && (
        <div
          role="status"
          className="tw-card"
          style={{
            borderColor: 'var(--status-warning-border)',
            background: 'var(--status-warning-bg)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 'var(--space-3)',
          }}
        >
          <div>
            <div className="type-headline" style={{ color: 'var(--status-warning-text)' }}>
              Complete Organization Onboarding
            </div>
            <div className="type-footnote" style={{ color: 'var(--text-primary)', marginTop: 2 }}>
              Configure your organization profile in Settings before publishing events.
            </div>
          </div>
          <Link to="/organizer/profile?tab=organization" style={{ textDecoration: 'none' }}>
            <Button variant="secondary">Complete Organization Setup</Button>
          </Link>
        </div>
      )}

      {status === 'loading' ? (
        <div className="kpi-grid-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="tw-card tw-dash-kpi-card">
              <LoadingSkeleton lines={2} />
            </div>
          ))}
        </div>
      ) : (
        <div className="kpi-grid-4" aria-label="Organization metrics">
          {kpiCards.map((kpi) => (
            <MotionCard key={kpi.id} className="tw-dash-kpi-card">
              <div className="tw-dash-kpi-header">
                <span className="tw-dash-kpi-label">{kpi.label}</span>
                <span className="tw-dash-kpi-icon">{kpi.icon}</span>
              </div>
              <div className="tw-dash-kpi-bottom">
                <span className="tw-dash-kpi-value tabular">
                  {status === 'ready' ? kpi.value : '—'}
                </span>
                {status === 'ready' && isDemoMode && (
                  <span className="tw-dash-kpi-source">Demo data</span>
                )}
              </div>
            </MotionCard>
          ))}
        </div>
      )}

      {status === 'unavailable' && (
        <UnavailableState
          title="Organizer Live Data Not Connected"
          reason={errorMessage}
          badgeTone="neutral"
          badgeLabel="Local Session"
        />
      )}

      {status === 'error' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
          <ErrorState
            title={isUnauthorized ? 'Session Authorization Required' : 'Unable to Load Dashboard Metrics'}
            message={errorMessage}
            onRetry={() => void loadDashboard()}
          />
          {isUnauthorized && (
            <div>
              <Button
                variant="secondary"
                onClick={() => {
                  logout();
                  navigate('/login', { replace: true });
                }}
              >
                <LogOut size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Sign in with Live Account</span>
              </Button>
            </div>
          )}
        </div>
      )}

      <section className="tw-quick-actions-bar" aria-label="Quick actions">
        <span className="type-callout" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
          Quick actions
        </span>

        <div className="tw-quick-actions-list">
          {can('create_event') && (
            <Link to="/organizer/events/create" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="primary">
                <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Create Event</span>
              </Button>
            </Link>
          )}
          {can('team') && (
            <Link to="/organizer/staff/workspace" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="secondary">
                <Users size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Manage Team</span>
              </Button>
            </Link>
          )}
          {can('analytics') && (
            <Link to="/organizer/analytics" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="secondary">
                <BarChart3 size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>View Analytics</span>
              </Button>
            </Link>
          )}
          {can('tickets') && (
            <Link to="/organizer/tickets" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="secondary">
                <Ticket size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Manage Tickets</span>
              </Button>
            </Link>
          )}
          {!can('tickets') && can('free_tickets') && (
            <Link to="/organizer/free-tickets" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="secondary">
                <Ticket size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Free Tickets</span>
              </Button>
            </Link>
          )}
          {can('scanner') && (
            <Link to="/organizer/scanner" style={{ textDecoration: 'none' }}>
              <Button size="sm" variant="secondary">
                <QrCode size={14} strokeWidth={1.5} aria-hidden="true" />
                <span>Gate Scanner</span>
              </Button>
            </Link>
          )}
        </div>
      </section>

      {can('events') ? (
        <section className="tw-card" aria-label="Events overview">
          <div className="tw-events-section-header">
            <div className="tw-events-section-title-group">
              <div>
                <h2 className="type-headline">Events</h2>
                <p className="type-caption" style={{ color: 'var(--text-tertiary)', margin: 0 }}>
                  Click any event row to view details, zones, and capacity.
                </p>
              </div>

              <div className="tw-events-count-strip" aria-label="Event summary counts">
                <span>
                  All events <strong className="tabular">{eventCounts.all}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Published <strong className="tabular" style={{ color: 'var(--status-success-text)' }}>{eventCounts.published}</strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Drafts <strong className="tabular" style={{ color: 'var(--status-orange-text)' }}>{eventCounts.draft}</strong>
                </span>
              </div>
            </div>

            <div className="tw-events-section-controls">
              <div style={{ width: 220 }}>
                <SearchField
                  compact
                  value={eventSearch}
                  onChange={setEventSearch}
                  placeholder="Search events..."
                  ariaLabel="Search dashboard events"
                />
              </div>
              <SegmentedControl<DashEventFilter>
                ariaLabel="Filter events by status"
                value={eventFilter}
                onChange={setEventFilter}
                options={[
                  { value: 'all', label: 'All' },
                  { value: 'published', label: 'Published' },
                  { value: 'draft', label: 'Draft' },
                ]}
              />
            </div>
          </div>

          <DataTable
            viewId="organizer.dashboard.events"
            density="standard"
            columns={eventColumns}
            rows={filteredEvents}
            rowKey={(ev) => ev.id}
            status={filteredEvents.length === 0 ? 'empty' : 'ready'}
            enablePagination
            initialPageSize={5}
            emptyTitle="No matching events"
            emptyDescription={
              can('create_event')
                ? 'Create an event and configure zones to begin selling tickets.'
                : 'No events matched your search or status filter.'
            }
            onRowClick={(ev) => navigate(`/organizer/events/${ev.id}`)}
          />
        </section>
      ) : (
        <section className="tw-card" aria-label="Gate & Allocation Operations">
          <h2 className="type-headline">Gate &amp; Allocation Operations</h2>
          <p className="type-caption" style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--space-3)' }}>
            Direct access to workflows authorized for your {roleLabel} role.
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            {can('scanner') && (
              <Link
                to="/organizer/scanner"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--separator)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                  <QrCode size={15} strokeWidth={1.5} aria-hidden="true" /> Gate Scanner &amp; Verification
                </span>
                <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            )}
            {can('free_tickets') && (
              <Link
                to="/organizer/free-tickets"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--separator)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                  <Ticket size={15} strokeWidth={1.5} aria-hidden="true" /> Assigned Complimentary Passes
                </span>
                <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            )}
            {can('assignments') && (
              <Link
                to="/organizer/staff/workspace?tab=assignments"
                style={{
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: 'var(--space-2) var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--separator)',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                  <Users size={15} strokeWidth={1.5} aria-hidden="true" /> Event Staff Assignments
                </span>
                <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            )}
          </div>
          {events.some((e) => e.status === 'draft') && (
            <div style={{ marginTop: 'var(--space-3)', display: 'inline-flex', alignItems: 'center', gap: 6 }} className="type-caption">
              <AlertCircle size={13} strokeWidth={1.5} aria-hidden="true" /> Draft items require zone setup.
            </div>
          )}
        </section>
      )}
    </div>
  );
}
