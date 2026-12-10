import { useCallback, useEffect, useState } from 'react';
import { AlertDialog } from '@base-ui/react/alert-dialog';
import { Edit3, Globe, Trash2, Users, X } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { FormField } from '../../../components/ui/FormField';
import { MotionModalContent } from '../../../components/motion';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { TextField } from '../../../components/ui/controls';
import { resolveModuleStatus } from '../../../config/statusRegistry';
import {
  deleteOrganizerEvent,
  getOrganizerEventOne,
  updateOrganizerEvent,
} from '../../../services/organizer/eventApi';
import { normalizeOrganizerMediaUrl } from '../../../services/organizer/zoneApi';
import type { EventZoneRecord, OrganizerEventRecord } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { ZonesSection } from '../zones/ZonesSection';

export function EventDetailsPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { eventId = '' } = useParams();
  const { user, token, can } = useOrganizerAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<OrganizerEventRecord | null>(null);
  const [zones, setZones] = useState<EventZoneRecord[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [isUnauthorized, setIsUnauthorized] = useState(false);
  const [actionMsg, setActionMsg] = useState('');
  const [lastUpdated, setLastUpdated] = useState('—');

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadEvent = useCallback(async () => {
    if (!eventId) return;
    setStatus('loading');
    setActionMsg('');
    setIsUnauthorized(false);
    const res = await getOrganizerEventOne(eventId, { token, baseUrlOverride, fetchImpl });
    setLastUpdated(
      new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    );
    if (!res.ok) {
      setActionMsg(res.message);
      setIsUnauthorized(Boolean(res.isUnauthorized));
      setStatus('error');
      return;
    }
    const raw = res.data as Record<string, unknown> | undefined;
    const found =
      (raw?.data as OrganizerEventRecord | undefined) ??
      (raw?.event as OrganizerEventRecord | undefined) ??
      (raw && 'id' in raw ? (raw as unknown as OrganizerEventRecord) : null);
    setEvent(found);
    setStatus(found ? 'ready' : 'error');
  }, [eventId, token, baseUrlOverride, fetchImpl]);

  useEffect(() => {
    void loadEvent();
  }, [loadEvent]);

  const bookingStarted =
    Boolean(event?.bookingStartDate && Date.now() >= new Date(event.bookingStartDate).getTime()) ||
    zones.some((z) => z.ticketsSold > 0);

  async function handlePublishToggle() {
    if (!event || user?.role !== 'organizer') return;
    const nextPublic = !event.isPublic;
    if (nextPublic && zones.length === 0) {
      setActionMsg('Cannot publish event: add at least one zone first.');
      return;
    }
    setActionMsg('');
    const res = await updateOrganizerEvent(
      event.id,
      { isPublic: nextPublic, status: nextPublic ? 'published' : 'draft' },
      { token, baseUrlOverride, fetchImpl }
    );
    if (!res.ok) {
      setActionMsg(res.message);
      return;
    }
    await loadEvent();
  }

  async function handleDeleteEvent() {
    if (!event || deleting) return;
    if (zones.length > 0) {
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
      const res = await deleteOrganizerEvent(event.id, deletePassword, {
        token,
        baseUrlOverride,
        fetchImpl,
      });
      if (!res.ok) {
        setDeleteError(res.message);
        return;
      }
      setShowDeleteConfirm(false);
      navigate('/organizer/events', { replace: true });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[{ label: 'Events', to: '/organizer/events' }, { label: event?.name ?? 'Event Details' }]}
        title={event?.name ?? 'Event Details'}
        subtitle={
          event
            ? `${event.category} · ${event.venueName} · ${event.startDate} – ${event.endDate}`
            : 'Inspect event status, venue details, and venue zone configurations.'
        }
        lastUpdated={lastUpdated}
        onRefresh={() => void loadEvent()}
        refreshing={status === 'loading'}
        secondaryActions={
          event ? (
            <>
              {!bookingStarted && can('events') && (
                <Link to={`/organizer/events/${event.id}/edit`} style={{ textDecoration: 'none' }}>
                  <Button variant="secondary">
                    <Edit3 size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Edit Event</span>
                  </Button>
                </Link>
              )}
              {can('assignments') && (
                <Link to={`/organizer/assignments/create?eventId=${event.id}&returnTo=${encodeURIComponent(`/organizer/events/${event.id}`)}`} style={{ textDecoration: 'none' }}>
                  <Button variant="secondary">
                    <Users size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Assign Staff</span>
                  </Button>
                </Link>
              )}
              {user?.role === 'organizer' && (
                <Button
                  variant="destructive-outline"
                  onClick={() => {
                    setDeleteError('');
                    setDeletePassword('');
                    setShowDeleteConfirm(true);
                  }}
                >
                  <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Delete Event</span>
                </Button>
              )}
            </>
          ) : undefined
        }
        primaryAction={
          event && user?.role === 'organizer' ? (
            <Button variant="primary" onClick={() => void handlePublishToggle()}>
              <Globe size={14} strokeWidth={1.5} aria-hidden="true" />
              <span>{event.isPublic ? 'Unpublish' : 'Publish Event'}</span>
            </Button>
          ) : undefined
        }
      />

      {status === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={5} /></div>
      )}

      {status === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Event Details"
          message={actionMsg || 'Event not found.'}
          isUnauthorized={isUnauthorized}
          onRetry={() => void loadEvent()}
        />
      )}

      {status === 'ready' && event && (
        <>
          {actionMsg && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{actionMsg}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
              <StatusBadge {...resolveModuleStatus('event', event.status)} />
              <StatusBadge tone={event.isPublic ? 'success' : 'neutral'} label={event.isPublic ? 'Public Listing' : 'Private Draft'} />
              <StatusBadge tone={event.refundable ? 'info' : 'neutral'} label={event.refundable ? 'Refundable' : 'Non-Refundable'} />
            </div>

            {event.description && (
              <p className="type-body" style={{ color: 'var(--text-secondary)', margin: 0 }}>{event.description}</p>
            )}

            <div className="kpi-grid-3">
              <div className="mini-stat">
                <span className="type-footnote">Venue &amp; City</span>
                <strong>{event.venueName}{event.city ? ` · ${[event.city, event.state].filter(Boolean).join(', ')}` : ''}</strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Booking Window</span>
                <strong className="tabular">
                  {event.bookingStartDate || event.startDate} → {event.bookingEndDate || event.endDate}
                </strong>
              </div>
              <div className="mini-stat">
                <span className="type-footnote">Full Address</span>
                <strong>{event.address || '—'}</strong>
              </div>
            </div>

            {(event.mainImageUrl || event.galleryImageUrl) && (
              <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
                {event.galleryImageUrl && (
                  <img
                    src={normalizeOrganizerMediaUrl(event.galleryImageUrl, baseUrlOverride)}
                    alt={`${event.name} gallery`}
                    style={{ width: 192, height: 108, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--separator)' }}
                  />
                )}
                {event.mainImageUrl && (
                  <img
                    src={normalizeOrganizerMediaUrl(event.mainImageUrl, baseUrlOverride)}
                    alt={`${event.name} poster`}
                    style={{ width: 86, height: 108, objectFit: 'cover', borderRadius: 10, border: '1px solid var(--separator)' }}
                  />
                )}
              </div>
            )}
          </section>

          <ZonesSection
            eventId={event.id}
            bookingStarted={bookingStarted}
            baseUrlOverride={baseUrlOverride}
            fetchImpl={fetchImpl}
            onZonesUpdated={setZones}
          />
        </>
      )}

      <AlertDialog.Root
        open={showDeleteConfirm}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setShowDeleteConfirm(false);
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
              zIndex: 61,
              width: 'min(460px, calc(100vw - 32px))',
            }}
          >
            <MotionModalContent style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <AlertDialog.Title className="type-title">Confirm Event Deletion</AlertDialog.Title>
              <AlertDialog.Close
                render={
                  <Button iconOnly variant="tertiary" aria-label="Close event delete dialog" tooltip="Close">
                    <X size={16} strokeWidth={1.5} aria-hidden="true" />
                  </Button>
                }
              />
            </div>
            <AlertDialog.Description className="type-body">
              {zones.length > 0
                ? 'Remove all zones from this event before deleting it.'
                : `Enter your password to permanently delete "${event?.name ?? 'this event'}".`}
            </AlertDialog.Description>
            {zones.length === 0 && (
              <FormField id="ev-del-pw" label="Organizer Password" error={deleteError || undefined} required>
                <TextField id="ev-del-pw" type="password" value={deletePassword} onChange={setDeletePassword} placeholder="Enter password" />
              </FormField>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="tertiary" onClick={() => setShowDeleteConfirm(false)}>Cancel</Button>
              {zones.length === 0 && (
                <Button variant="destructive" disabled={deleting} onClick={() => void handleDeleteEvent()}>
                  {deleting ? 'Deleting...' : 'Delete Event'}
                </Button>
              )}
            </div>
            </MotionModalContent>
          </AlertDialog.Popup>
        </AlertDialog.Portal>
      </AlertDialog.Root>
    </div>
  );
}
