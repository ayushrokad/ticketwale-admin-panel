import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import {
  Calendar,
  Edit3,
  Lock,
  MapPin,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { MotionCard, MotionModalContent } from '../../../components/motion';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { EmptyState, LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { SearchField, SegmentedControl, TextField } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import {
  deleteOrganizerEvent,
  getOrganizerEvents,
  updateOrganizerEvent,
} from '../../../services/organizer/eventApi';
import { getEventZones } from '../../../services/organizer/zoneApi';
import type { OrganizerEventRecord } from '../../../types/organizer';
import { formatCurrency, formatDateShort, formatNumber } from '../../../utils/formatters';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';

type EventsFilterTab = 'all' | 'published' | 'draft';

function formatEventDateRange(startDate?: string, endDate?: string): string {
  const s = formatDateShort(startDate);
  const e = formatDateShort(endDate);
  if (!startDate) return '—';
  if (!endDate || s === e) return s;
  return `${s} – ${e}`;
}

function isEventPublished(ev: OrganizerEventRecord): boolean {
  return (
    Boolean(ev.isPublic) ||
    ['published', 'ongoing', 'upcoming'].includes(ev.status.toLowerCase())
  );
}

function isBookingActive(ev: OrganizerEventRecord): boolean {
  if ((ev.ticketsSold ?? 0) > 0) return true;
  if (ev.bookingStartDate) {
    const parsed = new Date(ev.bookingStartDate).getTime();
    if (!Number.isNaN(parsed) && Date.now() >= parsed) return true;
  }
  return false;
}

export function OrganizerEventsPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { user, token, can } = useOrganizerAuth();

  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable' | 'error'>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [lastUpdated, setLastUpdated] = useState('—');
  const [events, setEvents] = useState<OrganizerEventRecord[]>([]);
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<EventsFilterTab>('all');
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<OrganizerEventRecord | null>(null);
  const [deleteZoneCount, setDeleteZoneCount] = useState<number>(0);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadEvents = useCallback(async () => {
    setStatus('loading');
    setErrorMessage('');
    setIsUnauthorized(false);
    const res = await getOrganizerEvents({ limit: 100 }, { token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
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

  const counts = useMemo(() => {
    const published = events.filter(isEventPublished).length;
    const draft = events.filter((ev) => !isEventPublished(ev) && ev.status.toLowerCase() === 'draft').length;
    return { all: events.length, published, draft };
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return events.filter((ev) => {
      const pub = isEventPublished(ev);
      const draft = !pub && ev.status.toLowerCase() === 'draft';
      if (activeFilter === 'published' && !pub) return false;
      if (activeFilter === 'draft' && !draft) return false;
      if (q) {
        const hay = `${ev.name} ${ev.category} ${ev.venueName} ${ev.city ?? ''} ${ev.state ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [events, activeFilter, search]);

  async function handlePublishToggle(ev: OrganizerEventRecord) {
    if (user?.role !== 'organizer' || togglingId) return;
    const currentlyPublished = isEventPublished(ev);
    const nextPublic = !currentlyPublished;

    if (nextPublic && (ev.zoneCount ?? 0) === 0) {
      setActionError(`Cannot publish "${ev.name}": add at least one zone first.`);
      return;
    }

    setActionError('');
    setTogglingId(ev.id);
    try {
      const res = await updateOrganizerEvent(
        ev.id,
        { isPublic: nextPublic, status: nextPublic ? 'published' : 'draft' },
        { token, baseUrlOverride, fetchImpl }
      );
      if (!res.ok) {
        setActionError(res.message);
        return;
      }
      await loadEvents();
    } finally {
      setTogglingId(null);
    }
  }

  async function handleOpenDeleteDialog(ev: OrganizerEventRecord) {
    setDeleteError('');
    setDeletePassword('');
    setDeleteTarget(ev);
    setDeleteZoneCount(ev.zoneCount ?? 0);

    const zRes = await getEventZones(ev.id, { token, baseUrlOverride, fetchImpl });
    if (zRes.ok) {
      const zList = zRes.data?.data ?? zRes.data?.zones ?? [];
      if (Array.isArray(zList)) {
        setDeleteZoneCount(zList.length);
      }
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget || deleting) return;
    if (deleteZoneCount > 0) {
      setDeleteError('Cannot delete event while zones still exist. Delete all zones first.');
      return;
    }
    if (!deletePassword) {
      setDeleteError('Enter your password to confirm deleting this event.');
      return;
    }
    setDeleteError('');
    setDeleting(true);
    try {
      const res = await deleteOrganizerEvent(deleteTarget.id, deletePassword, {
        token,
        baseUrlOverride,
        fetchImpl,
      });
      if (!res.ok) {
        setDeleteError(res.message);
        return;
      }
      setDeleteTarget(null);
      setDeletePassword('');
      await loadEvents();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Ticketwale Operations', to: '/organizer/dashboard' },
          { label: 'Events' },
        ]}
        title="Events"
        subtitle="Create events, configure zones and ticket categories, assign Gate Staff, and control publishing."
        lastUpdated={lastUpdated}
        onRefresh={() => void loadEvents()}
        refreshing={status === 'loading'}
        primaryAction={
          can('create_event') ? (
            <Link to="/organizer/events/create" style={{ textDecoration: 'none' }}>
              <Button variant="primary">
                <Plus size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Create Event</span>
              </Button>
            </Link>
          ) : undefined
        }
      />

      <div className="tw-events-toolbar">
        <div style={{ width: 'min(340px, 100%)' }}>
          <SearchField
            value={search}
            onChange={setSearch}
            placeholder="Search events, venue, or city"
            ariaLabel="Search events, venue, or city"
          />
        </div>

        <SegmentedControl<EventsFilterTab>
          ariaLabel="Event listing tabs"
          value={activeFilter}
          onChange={setActiveFilter}
          options={[
            { value: 'all', label: `All (${counts.all})` },
            { value: 'published', label: `Published (${counts.published})` },
            { value: 'draft', label: `Draft (${counts.draft})` },
          ]}
        />
      </div>

      {actionError && (
        <div role="alert" className="auth-alert is-error">
          <span className="type-footnote">{actionError}</span>
        </div>
      )}

      {status === 'loading' && (
        <div className="tw-events-card-grid">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="tw-card tw-event-mgmt-card">
              <LoadingSkeleton lines={5} />
            </div>
          ))}
        </div>
      )}

      {(status === 'error' || status === 'unavailable') && (
        <OrganizerStatusAlert
          status={status}
          title="Unable to Load Events"
          message={errorMessage}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadEvents()}
        />
      )}

      {status === 'ready' && filteredEvents.length === 0 && (
        <section className="tw-card">
          <EmptyState
            title="No matching events"
            description={
              can('create_event')
                ? 'Create a new event or adjust your search and filter selection.'
                : 'No events match your current search or filter criteria.'
            }
          />
        </section>
      )}

      {status === 'ready' && filteredEvents.length > 0 && (
        <div className="tw-events-card-grid">
          {filteredEvents.map((ev) => {
            const pub = isEventPublished(ev);
            const bookingLocked = isBookingActive(ev);
            const zonesCount = ev.zoneCount ?? 0;
            const hasZones = zonesCount > 0;
            const isOrganizerRole = user?.role === 'organizer';
            const badge = resolveModuleStatus('event', ev.status);

            return (
              <MotionCard key={ev.id} className="tw-event-mgmt-card">
                <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                  <div className="tw-event-badges-row">
                    <StatusBadge tone={badge.tone} label={badge.label} />
                    <span className="tw-event-cat-pill">{ev.category}</span>
                    {bookingLocked && (
                      <span
                        className="tw-pill tw-pill-info"
                        style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                      >
                        <Lock size={11} strokeWidth={1.75} aria-hidden="true" />
                        <span>Booking Active</span>
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <h2 className="tw-event-card-title">{ev.name}</h2>
                    <p className="tw-event-card-desc">
                      {ev.description?.trim() || 'Configure event zones, ticket categories, and gate assignments.'}
                    </p>
                  </div>

                  <div className="tw-event-meta-row">
                    <span className="tw-event-meta-item tabular">
                      <Calendar size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>{formatEventDateRange(ev.startDate, ev.endDate)}</span>
                    </span>
                    <span className="tw-event-meta-item">
                      <MapPin size={14} strokeWidth={1.6} aria-hidden="true" />
                      <span>{[ev.venueName, ev.city, ev.state].filter(Boolean).join(', ')}</span>
                    </span>
                  </div>

                  <div className="tw-event-stats-strip">
                    <span className="tw-event-stat-pill tabular">
                      {formatCurrency(ev.revenue ?? 0, 'INR', true)} Sales
                    </span>
                    <span className="tw-event-stat-pill tabular">
                      {String(zonesCount).padStart(2, '0')} Zones
                    </span>
                    <span className="tw-event-stat-pill tabular">
                      {formatNumber(ev.ticketsSold ?? 0)} / {formatNumber(ev.totalCapacity ?? 0)} Sold
                    </span>
                  </div>
                </div>

                <div className="tw-event-card-footer">
                  <div className="tw-event-card-footer-group">
                    {isOrganizerRole && (
                      <Button
                        size="sm"
                        variant={pub ? 'secondary' : 'primary'}
                        disabled={togglingId === ev.id || (!pub && !hasZones)}
                        loading={togglingId === ev.id}
                        onClick={() => void handlePublishToggle(ev)}
                      >
                        <span>{pub ? 'Set Draft' : 'Publish'}</span>
                      </Button>
                    )}

                    {can('events') && !bookingLocked && (
                      <Link to={`/organizer/events/${ev.id}/edit`} style={{ textDecoration: 'none' }}>
                        <Button size="sm" variant="secondary">
                          <Edit3 size={13} strokeWidth={1.6} aria-hidden="true" />
                          <span>Edit</span>
                        </Button>
                      </Link>
                    )}

                    {bookingLocked && (
                      <span className="tw-event-lock-note">Editing locked (booking started)</span>
                    )}

                    {!pub && !hasZones && (
                      <span className="tw-event-warn-note">Needs ≥ 1 zone to publish</span>
                    )}
                  </div>

                  <div className="tw-event-card-footer-group">
                    {isOrganizerRole && (
                      <Button
                        size="sm"
                        variant="destructive-outline"
                        aria-label={`Delete ${ev.name}`}
                        onClick={() => void handleOpenDeleteDialog(ev)}
                      >
                        <Trash2 size={13} strokeWidth={1.6} aria-hidden="true" />
                        <span>Delete</span>
                      </Button>
                    )}

                    <Link to={`/organizer/events/${ev.id}`} style={{ textDecoration: 'none' }}>
                      <Button size="sm" variant="secondary">
                        <span>Details &amp; Zones</span>
                      </Button>
                    </Link>
                  </div>
                </div>
              </MotionCard>
            );
          })}
        </div>
      )}

      <AlertDialog.Root
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen && !deleting) setDeleteTarget(null);
        }}
      >
        <AlertDialog.Portal>
          <AlertDialog.Backdrop className="overlay-backdrop" />
          <AlertDialog.Popup
            className="modal-panel surface-raised"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 62,
              width: 'min(440px, calc(100vw - 32px))',
            }}
          >
            <MotionModalContent style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <div className="modal-panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <AlertDialog.Title className="type-title">Delete Event</AlertDialog.Title>
                <Button iconOnly variant="tertiary" aria-label="Close delete confirmation" onClick={() => setDeleteTarget(null)}>
                  <X size={16} strokeWidth={1.5} aria-hidden="true" />
                </Button>
              </div>
              <div className="modal-panel-body" style={{ gap: 'var(--space-3)' }}>
                <AlertDialog.Description className="type-body" style={{ margin: 0 }}>
                  {deleteZoneCount > 0
                    ? `"${deleteTarget?.name ?? 'This event'}" currently has ${deleteZoneCount} zone(s). Delete all zones inside Details & Zones before deleting the event.`
                    : `Enter your Organizer password to permanently delete "${deleteTarget?.name ?? 'this event'}". This action cannot be undone.`}
                </AlertDialog.Description>
                <FormField id="ev-list-del-pw" label="Organizer Password" error={deleteError || undefined}>
                  <TextField
                    id="ev-list-del-pw"
                    type="password"
                    value={deletePassword}
                    disabled={deleteZoneCount > 0}
                    onChange={setDeletePassword}
                    placeholder="Confirm password"
                  />
                </FormField>
              </div>
              <div className="modal-panel-footer">
                <Button variant="tertiary" onClick={() => setDeleteTarget(null)}>Cancel</Button>
                <Button variant="destructive" loading={deleting} disabled={deleting || deleteZoneCount > 0} onClick={() => void handleConfirmDelete()}>
                  <span>{deleting ? 'Deleting...' : 'Delete Event'}</span>
                </Button>
              </div>
            </MotionModalContent>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
