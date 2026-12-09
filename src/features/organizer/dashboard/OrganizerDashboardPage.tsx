import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Building2, LogOut, Plus, QrCode, Ticket, Users } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { PageHeader } from '../../../components/ui/PageHeader';
import { EmptyState, ErrorState, LoadingSkeleton, UnavailableState } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SummaryKpiGrid, type SimpleKpiMetric } from '../../../components/ui/SummaryKpiGrid';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import { getOrganizerEvents } from '../../../services/organizer/eventApi';
import { getOrganizerOrganization } from '../../../services/organizer/organizationApi';
import { organizerRequest } from '../../../services/organizer/organizerApiClient';
import type { OrganizationProfile, OrganizerDashboardMetrics, OrganizerEventRecord } from '../../../types/organizer';
import { formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { ORGANIZER_ROLE_LABELS } from '../auth/organizerPermissions';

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
  const [recentEvents, setRecentEvents] = useState<OrganizerEventRecord[]>([]);
  const [orgNeedsSetup, setOrgNeedsSetup] = useState(false);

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
        ? getOrganizerEvents({ limit: 5 }, { token, baseUrlOverride, fetchImpl })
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
      setRecentEvents(Array.isArray(evList) ? evList.slice(0, 5) : []);
    } else {
      setRecentEvents([]);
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
  const kpiStatus = status === 'ready' ? 'ready' : status === 'error' ? 'error' : 'unavailable';

  const roleSubtitle =
    user?.role === 'admin'
      ? 'Delegated event management, staff scheduling, and ticket inventory.'
      : user?.role === 'sub_admin'
        ? 'Gate readiness, scanner operations, staff supervision, and complimentary stock.'
        : 'Organization performance, event operations, and gate check-ins.';

  const summaryKpis: SimpleKpiMetric[] = useMemo(
    () => [
      {
        id: 'org-kpi-revenue',
        label: 'Revenue',
        value: metrics ? `₹${metrics.revenue.toLocaleString('en-IN')}` : null,
        status: kpiStatus,
        sublabel: 'Total event sales',
        tooltip: 'Gross ticket revenue credited to your organization across active events.',
      },
      {
        id: 'org-kpi-sold',
        label: 'Tickets Sold',
        value: metrics ? formatNumber(metrics.ticketsSold) : null,
        status: kpiStatus,
        sublabel: 'Issued tickets',
        tooltip: 'Total confirmed paid and issued tickets across your events.',
      },
      {
        id: 'org-kpi-active',
        label: 'Active Events',
        value: metrics ? formatNumber(metrics.activeEvents) : null,
        status: kpiStatus,
        sublabel: 'Published & live',
        tooltip: 'Published events currently open for ticket bookings or ongoing.',
      },
      {
        id: 'org-kpi-checkins',
        label: "Today's Check-ins",
        value: metrics ? formatNumber(metrics.todaysCheckIns) : null,
        status: kpiStatus,
        sublabel: 'Gate entries today',
        tooltip: 'Verified gate entries scanned across venue gates today.',
      },
    ],
    [metrics, kpiStatus]
  );

  const attentionItems = useMemo(
    () =>
      recentEvents
        .filter((ev) => ev.status === 'draft')
        .map((ev) => ({
          id: ev.id,
          name: ev.name,
          reason:
            (ev.zoneCount ?? 0) === 0
              ? 'Draft without zones — add at least 1 zone before publishing.'
              : 'Draft configured with zones — ready for review & publishing.',
        })),
    [recentEvents]
  );

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Overview', to: '/organizer/dashboard' }, { label: 'Organizer Dashboard' }]}
        title="Organizer Dashboard"
        subtitle={roleSubtitle}
        lastUpdated={lastUpdated}
        onRefresh={() => void loadDashboard()}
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

      {status === 'ready' && orgNeedsSetup && (
        <div role="status" className="tw-card" style={{ borderColor: 'var(--status-warning-border)', background: 'var(--status-warning-bg)', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-3)' }}>
          <div>
            <div className="type-headline" style={{ color: 'var(--status-warning-text)' }}>Complete Organization Onboarding</div>
            <div className="type-footnote" style={{ color: 'var(--text-primary)', marginTop: 2 }}>
              Your organization profile has not been submitted yet. Configure organization details before publishing events.
            </div>
          </div>
          <Link to="/organizer/organizations/create" style={{ textDecoration: 'none' }}>
            <Button variant="secondary">Complete Organization Setup</Button>
          </Link>
        </div>
      )}

      {status === 'loading' ? (
        <div className="kpi-grid-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="tw-card">
              <LoadingSkeleton lines={3} />
            </div>
          ))}
        </div>
      ) : (
        <SummaryKpiGrid metrics={summaryKpis} />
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

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
          gap: 'var(--space-4)',
          alignItems: 'start',
        }}
      >
        {can('events') ? (
          <section className="tw-card" aria-label="Your Events">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 'var(--space-3)' }}>
              <div>
                <h2 className="type-headline">Your Events</h2>
                <p className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
                  Recent and active events under your organization
                </p>
              </div>
              <Link to="/organizer/events" className="tw-link type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                <span>View Events</span>
                <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
              </Link>
            </div>

            {recentEvents.length === 0 ? (
              <EmptyState
                title="No recent events"
                description={
                  can('create_event')
                    ? 'Create an event and configure zones to begin ticket sales.'
                    : 'Events visible to your role will appear here.'
                }
              />
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                {recentEvents.map((ev) => (
                  <Link
                    key={ev.id}
                    to={`/organizer/events/${ev.id}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 'var(--space-3)',
                      padding: 'var(--space-2) var(--space-3)',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--separator)',
                      textDecoration: 'none',
                      color: 'inherit',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div className="type-callout" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>
                        {ev.name}
                      </div>
                      <div className="type-caption" style={{ color: 'var(--text-tertiary)' }}>
                        {ev.startDate} · Zones: {ev.zoneCount ?? 0} · Sold: {formatNumber(ev.ticketsSold ?? 0)}
                      </div>
                    </div>
                    <StatusBadge {...resolveModuleStatus('event', ev.status)} />
                  </Link>
                ))}
              </div>
            )}
          </section>
        ) : (
          <section className="tw-card" aria-label="Operational Shortcuts">
            <h2 className="type-headline">Gate &amp; Allocation Operations</h2>
            <p className="type-caption" style={{ color: 'var(--text-tertiary)', marginBottom: 'var(--space-3)' }}>
              Direct access to workflows authorized for your {roleLabel} role.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              {can('scanner') && (
                <Link to="/organizer/scanner" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--separator)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                    <QrCode size={15} strokeWidth={1.5} aria-hidden="true" /> Gate Scanner &amp; Verification
                  </span>
                  <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              )}
              {can('free_tickets') && (
                <Link to="/organizer/tickets?tab=complimentary" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--separator)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                    <Ticket size={15} strokeWidth={1.5} aria-hidden="true" /> Assigned Complimentary Passes
                  </span>
                  <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              )}
              {can('assignments') && (
                <Link to="/organizer/assignments" style={{ textDecoration: 'none', color: 'inherit', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 'var(--space-2) var(--space-3)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--separator)' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', fontWeight: 600 }} className="type-callout">
                    <Users size={15} strokeWidth={1.5} aria-hidden="true" /> Event Staff Assignments
                  </span>
                  <ArrowRight size={14} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <section className="tw-card tw-card-compact" aria-label="Organization overview">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                <Building2 size={15} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                <span className="type-caption" style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>
                  Organization Overview
                </span>
              </div>
              <StatusBadge tone="success" label={`${roleLabel} Workspace`} />
            </div>

            <div className="type-headline" style={{ marginTop: 'var(--space-2)' }}>
              {metrics?.organizationName ?? user?.organizationName ?? 'Ticketwale Organization'}
            </div>
            <div className="type-footnote" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
              Welcome, {user?.name ?? user?.email ?? 'Ticketwale Member'}
            </div>

            {can('organization_setup') && (
              <div style={{ marginTop: 'var(--space-3)' }}>
                <Link to="/organizer/organizations/create" className="tw-link type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none' }}>
                  <span>Organization Profile</span>
                  <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </div>
            )}
          </section>

          {can('events') && (
            <section className="tw-card tw-card-compact" aria-label="Needs Attention">
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)', marginBottom: 'var(--space-2)' }}>
                <AlertCircle size={15} strokeWidth={1.5} style={{ color: 'var(--text-secondary)' }} aria-hidden="true" />
                <h2 className="type-headline">Needs Attention</h2>
              </div>

              {attentionItems.length === 0 ? (
                <p className="type-footnote" style={{ color: 'var(--text-secondary)', margin: 0 }}>
                  No pending draft configuration items found.
                </p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                  {attentionItems.map((item) => (
                    <Link
                      key={item.id}
                      to={`/organizer/events/${item.id}`}
                      style={{ textDecoration: 'none', color: 'inherit', display: 'block', paddingTop: 'var(--space-1)', borderTop: '1px solid var(--separator)' }}
                    >
                      <div className="type-footnote" style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{item.name}</div>
                      <div className="type-caption" style={{ color: 'var(--text-secondary)' }}>{item.reason}</div>
                    </Link>
                  ))}
                </div>
              )}
            </section>
          )}

          {can('team') && (
            <section className="tw-card tw-card-compact" aria-label="Team and Staff">
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 'var(--space-2)' }}>
                <div>
                  <div className="type-headline" style={{ display: 'inline-flex', alignItems: 'center', gap: 'var(--space-2)' }}>
                    <Users size={15} strokeWidth={1.5} aria-hidden="true" />
                    <span>Team Directory</span>
                  </div>
                  <div className="type-footnote" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                    Subordinate accounts &amp; credentials
                  </div>
                </div>
                <Link to="/organizer/staff/workspace" className="tw-link type-footnote" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, textDecoration: 'none', whiteSpace: 'nowrap' }}>
                  <span>Open Directory</span>
                  <ArrowRight size={13} strokeWidth={1.5} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
