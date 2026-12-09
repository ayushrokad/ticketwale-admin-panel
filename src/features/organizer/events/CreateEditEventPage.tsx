import React, { useEffect, useState } from 'react';
import { Lock } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { ImageUploadField } from '../../../components/ui/ImageUploadField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { Checkbox, SelectField, TextArea, TextField } from '../../../components/ui/controls';
import {
  createOrganizerEvent,
  getOrganizerEventOne,
  updateOrganizerEvent,
  uploadEventImage,
} from '../../../services/organizer/eventApi';
import { getEventZones, normalizeOrganizerMediaUrl } from '../../../services/organizer/zoneApi';
import type { OrganizerEventRecord } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

const MAX_EVENT_IMG_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function toDateTimeInputValue(raw?: string): string {
  if (!raw) return '';
  const trimmed = raw.trim();
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(trimmed)) {
    return trimmed.slice(0, 16);
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T10:00`;
  }
  const d = new Date(trimmed);
  if (Number.isNaN(d.getTime())) return trimmed;
  return d.toISOString().slice(0, 16);
}

export function CreateEditEventPage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { eventId } = useParams();
  const isEdit = Boolean(eventId);
  const { token } = useOrganizerAuth();
  const navigate = useNavigate();

  const [loadStatus, setLoadStatus] = useState<'ready' | 'loading' | 'error'>(isEdit ? 'loading' : 'ready');
  const [loadError, setLoadError] = useState('');
  const [loadUnauthorized, setLoadUnauthorized] = useState(false);

  const [existingStatus, setExistingStatus] = useState<OrganizerEventRecord['status']>('draft');
  const [existingIsPublic, setExistingIsPublic] = useState(false);
  const [bookingStarted, setBookingStarted] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Music');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [bookingStartDate, setBookingStartDate] = useState('');
  const [bookingEndDate, setBookingEndDate] = useState('');
  const [venueName, setVenueName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [address, setAddress] = useState('');
  const [locationLink, setLocationLink] = useState('');
  const [refundable, setRefundable] = useState(false);

  const [existingMainUrl, setExistingMainUrl] = useState('');
  const [existingGalleryUrl, setExistingGalleryUrl] = useState('');
  const [mainImageFile, setMainImageFile] = useState<File | null>(null);
  const [galleryImageFile, setGalleryImageFile] = useState<File | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!isEdit || !eventId) {
      setLoadStatus('ready');
      return;
    }
    let cancelled = false;
    setLoadStatus('loading');
    void (async () => {
      const [evRes, zoneRes] = await Promise.all([
        getOrganizerEventOne(eventId, { token, baseUrlOverride, fetchImpl }),
        getEventZones(eventId, { token, baseUrlOverride, fetchImpl }),
      ]);
      if (cancelled) return;
      if (!evRes.ok) {
        setLoadStatus('error');
        setLoadError(evRes.message);
        setLoadUnauthorized(Boolean(evRes.isUnauthorized));
        return;
      }
      const raw = evRes.data as Record<string, unknown> | undefined;
      const ev =
        (raw?.data as OrganizerEventRecord | undefined) ??
        (raw?.event as OrganizerEventRecord | undefined) ??
        (raw && 'id' in raw ? (raw as unknown as OrganizerEventRecord) : null);
      if (!ev) {
        setLoadStatus('error');
        setLoadError('Event details could not be loaded.');
        return;
      }

      const zones = zoneRes.ok ? zoneRes.data?.data ?? zoneRes.data?.zones ?? [] : [];
      const hasSoldTickets =
        (ev.ticketsSold ?? 0) > 0 || (Array.isArray(zones) && zones.some((z) => (z.ticketsSold ?? 0) > 0));
      const startPassed =
        Boolean(ev.bookingStartDate) && Date.now() >= new Date(ev.bookingStartDate as string).getTime();

      setBookingStarted(hasSoldTickets || startPassed);
      setExistingStatus(ev.status ?? 'draft');
      setExistingIsPublic(Boolean(ev.isPublic));
      setName(ev.name ?? '');
      setDescription(ev.description ?? '');
      setCategory(ev.category ?? 'Music');
      setStartDate(toDateTimeInputValue(ev.startDate));
      setEndDate(toDateTimeInputValue(ev.endDate));
      setBookingStartDate(toDateTimeInputValue(ev.bookingStartDate));
      setBookingEndDate(toDateTimeInputValue(ev.bookingEndDate));
      setVenueName(ev.venueName ?? '');
      setPinCode(ev.pinCode ?? '');
      setCity(ev.city ?? '');
      setStateName(ev.state ?? '');
      setAddress(ev.address ?? '');
      setLocationLink(ev.locationLink ?? '');
      setRefundable(Boolean(ev.refundable));
      setExistingMainUrl(ev.mainImageUrl ?? '');
      setExistingGalleryUrl(ev.galleryImageUrl ?? '');
      setIsDirty(false);
      setLoadStatus('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [isEdit, eventId, token, baseUrlOverride, fetchImpl]);

  const cancelTarget = isEdit && eventId ? `/organizer/events/${eventId}` : '/organizer/events';
  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    isDirty && !submitting && !bookingStarted
  );

  function validateFile(file?: File): string | null {
    if (!file) return null;
    if (!ALLOWED_TYPES.includes(file.type)) return 'Only JPG, PNG, and WebP images are supported.';
    if (file.size > MAX_EVENT_IMG_BYTES) return 'Event image must not exceed 5 MB.';
    return null;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || bookingStarted) return;

    if (!name.trim() || !startDate || !endDate || !venueName.trim()) {
      setErrorMsg('Event name, start/end dates, and venue name are required.');
      return;
    }
    if (new Date(endDate) < new Date(startDate)) {
      setErrorMsg('Event end date must be after start date.');
      return;
    }
    if (bookingStartDate && bookingEndDate && new Date(bookingEndDate) < new Date(bookingStartDate)) {
      setErrorMsg('Booking end date must be after booking start date.');
      return;
    }
    if (pinCode.trim() && !/^\d{6}$/.test(pinCode.trim())) {
      setErrorMsg('PIN Code must be a valid 6-digit postal code.');
      return;
    }
    if (locationLink.trim() && !/^https:\/\//i.test(locationLink.trim())) {
      setErrorMsg('Venue location link must start with https://');
      return;
    }

    const mainErr = validateFile(mainImageFile ?? undefined);
    const galErr = validateFile(galleryImageFile ?? undefined);
    if (mainErr || galErr) {
      setErrorMsg(mainErr ?? galErr ?? 'Invalid image file.');
      return;
    }

    setErrorMsg('');
    setSubmitting(true);
    try {
      let mainImageUrl = existingMainUrl || undefined;
      let galleryImageUrl = existingGalleryUrl || undefined;

      if (mainImageFile) {
        const up = await uploadEventImage(mainImageFile, { token, baseUrlOverride, fetchImpl });
        if (!up.ok) {
          setErrorMsg(`Main image upload failed: ${up.message}`);
          return;
        }
        mainImageUrl = up.data?.url ?? up.data?.fileUrl ?? up.data?.data?.url;
      }
      if (galleryImageFile) {
        const up = await uploadEventImage(galleryImageFile, { token, baseUrlOverride, fetchImpl });
        if (!up.ok) {
          setErrorMsg(`Gallery image upload failed: ${up.message}`);
          return;
        }
        galleryImageUrl = up.data?.url ?? up.data?.fileUrl ?? up.data?.data?.url;
      }

      const payload: Partial<OrganizerEventRecord> = {
        name: name.trim(),
        description: description.trim(),
        category,
        status: isEdit ? existingStatus : 'draft',
        isPublic: isEdit ? existingIsPublic : false,
        startDate,
        endDate,
        bookingStartDate: bookingStartDate || startDate,
        bookingEndDate: bookingEndDate || endDate,
        venueName: venueName.trim(),
        pinCode: pinCode.trim(),
        city: city.trim(),
        state: stateName.trim(),
        address: address.trim(),
        locationLink: locationLink.trim(),
        refundable,
        ...(mainImageUrl ? { mainImageUrl } : {}),
        ...(galleryImageUrl ? { galleryImageUrl } : {}),
      };

      const res =
        isEdit && eventId
          ? await updateOrganizerEvent(eventId, payload, { token, baseUrlOverride, fetchImpl })
          : await createOrganizerEvent(payload, { token, baseUrlOverride, fetchImpl });

      if (!res.ok) {
        setErrorMsg(res.message);
        return;
      }

      setIsDirty(false);
      const targetId = res.data?.data?.id ?? eventId;
      navigate(targetId ? `/organizer/events/${targetId}` : '/organizer/events', { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Events', to: '/organizer/events' },
          ...(isEdit && eventId ? [{ label: name || 'Event Details', to: `/organizer/events/${eventId}` }] : []),
          { label: isEdit ? 'Edit Event' : 'Create Event' },
        ]}
        title={isEdit ? 'Edit Event' : 'Create Event'}
        subtitle={
          isEdit
            ? 'Update scheduled metadata, media, and venue location while preserving active publication status.'
            : 'Events begin in Draft status until at least one zone with ticket categories is configured.'
        }
        secondaryActions={
          <Button variant="secondary" onClick={() => requestLeave(cancelTarget)}>
            <span>Back</span>
          </Button>
        }
      />

      {loadStatus === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={6} /></div>
      )}

      {loadStatus === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Event Details"
          message={loadError}
          isUnauthorized={loadUnauthorized}
        />
      )}

      {loadStatus === 'ready' && bookingStarted && (
        <div role="status" className="tw-card" style={{ borderColor: 'var(--status-warning-border)', background: 'var(--status-warning-bg)', maxWidth: 840 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--status-warning-text)' }}>
            <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
            <strong className="type-callout">Event Editing Locked</strong>
          </div>
          <p className="type-footnote" style={{ margin: '6px 0 12px', color: 'var(--text-primary)' }}>
            Ticket bookings have already opened or tickets have been sold for this event, so core schedule, venue, and policy fields can no longer be edited.
          </p>
          <Button variant="secondary" onClick={() => navigate(cancelTarget)}>
            <span>Return to Event Details</span>
          </Button>
        </div>
      )}

      {loadStatus === 'ready' && (
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 840 }}>
          {errorMsg && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{errorMsg}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">1. Media &amp; Visual Assets</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--space-3)' }}>
              <ImageUploadField
                id="ev-gallery"
                label="Gallery / Banner Image (16:9 Landscape, max 5MB)"
                purpose="event_gallery"
                disabled={bookingStarted}
                existingImageUrl={existingGalleryUrl ? normalizeOrganizerMediaUrl(existingGalleryUrl, baseUrlOverride) : undefined}
                stagedFile={galleryImageFile}
                onFileChange={(file) => {
                  setGalleryImageFile(file);
                  setIsDirty(true);
                }}
              />
              <ImageUploadField
                id="ev-main"
                label="Main Poster (4:5 Portrait, max 5MB)"
                purpose="event_poster"
                disabled={bookingStarted}
                existingImageUrl={existingMainUrl ? normalizeOrganizerMediaUrl(existingMainUrl, baseUrlOverride) : undefined}
                stagedFile={mainImageFile}
                onFileChange={(file) => {
                  setMainImageFile(file);
                  setIsDirty(true);
                }}
              />
            </div>
          </section>

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">2. Event Details</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 'var(--space-3)' }}>
              <FormField id="ev-name" label="Event Name" required>
                <TextField id="ev-name" disabled={bookingStarted} value={name} onChange={(v) => { setName(v); setIsDirty(true); }} placeholder="e.g. Sunburn Arena Mumbai" />
              </FormField>
              <FormField id="ev-cat" label="Category" required>
                <SelectField
                  ariaLabel="Event Category"
                  disabled={bookingStarted}
                  value={category}
                  onChange={(v) => { setCategory(v); setIsDirty(true); }}
                  searchable={false}
                  options={[
                    { value: 'Music', label: 'Music' },
                    { value: 'Sports', label: 'Sports' },
                    { value: 'Comedy', label: 'Comedy' },
                    { value: 'Theatre', label: 'Theatre' },
                    { value: 'Festival', label: 'Festival' },
                  ]}
                />
              </FormField>
            </div>

            <FormField id="ev-desc" label="Description">
              <TextArea
                id="ev-desc"
                rows={3}
                disabled={bookingStarted}
                value={description}
                onChange={(v) => { setDescription(v); setIsDirty(true); }}
                placeholder="Describe event lineup, gates, and entry guidelines"
              />
            </FormField>
          </section>

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">3. Event Schedule &amp; Booking Window</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)' }}>
              <FormField id="ev-start" label="Event Start Date & Time" required>
                <div className="tw-ctrl-box is-text">
                  <input
                    id="ev-start"
                    type="datetime-local"
                    disabled={bookingStarted}
                    value={startDate}
                    onChange={(e) => { setStartDate(e.target.value); setIsDirty(true); }}
                    className="tw-ctrl-input"
                  />
                </div>
              </FormField>
              <FormField id="ev-end" label="Event End Date & Time" required>
                <div className="tw-ctrl-box is-text">
                  <input
                    id="ev-end"
                    type="datetime-local"
                    disabled={bookingStarted}
                    value={endDate}
                    onChange={(e) => { setEndDate(e.target.value); setIsDirty(true); }}
                    className="tw-ctrl-input"
                  />
                </div>
              </FormField>
              <FormField id="ev-bstart" label="Booking Start Date">
                <div className="tw-ctrl-box is-text">
                  <input
                    id="ev-bstart"
                    type="datetime-local"
                    disabled={bookingStarted}
                    value={bookingStartDate}
                    onChange={(e) => { setBookingStartDate(e.target.value); setIsDirty(true); }}
                    className="tw-ctrl-input"
                  />
                </div>
              </FormField>
              <FormField id="ev-bend" label="Booking End Date">
                <div className="tw-ctrl-box is-text">
                  <input
                    id="ev-bend"
                    type="datetime-local"
                    disabled={bookingStarted}
                    value={bookingEndDate}
                    onChange={(e) => { setBookingEndDate(e.target.value); setIsDirty(true); }}
                    className="tw-ctrl-input"
                  />
                </div>
              </FormField>
            </div>
          </section>

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">4. Venue &amp; Policy</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-3)' }}>
              <FormField id="ev-venue" label="Venue Name" required>
                <TextField id="ev-venue" disabled={bookingStarted} value={venueName} onChange={(v) => { setVenueName(v); setIsDirty(true); }} placeholder="Venue name" />
              </FormField>
              <FormField id="ev-pin" label="PIN Code">
                <TextField id="ev-pin" disabled={bookingStarted} value={pinCode} onChange={(v) => { setPinCode(v); setIsDirty(true); }} placeholder="400001" />
              </FormField>
              <FormField id="ev-city" label="City">
                <TextField id="ev-city" disabled={bookingStarted} value={city} onChange={(v) => { setCity(v); setIsDirty(true); }} placeholder="Mumbai" />
              </FormField>
              <FormField id="ev-state" label="State">
                <TextField id="ev-state" disabled={bookingStarted} value={stateName} onChange={(v) => { setStateName(v); setIsDirty(true); }} placeholder="Maharashtra" />
              </FormField>
            </div>

            <FormField id="ev-addr" label="Address">
              <TextField id="ev-addr" disabled={bookingStarted} value={address} onChange={(v) => { setAddress(v); setIsDirty(true); }} placeholder="Full street address" />
            </FormField>

            <FormField id="ev-map" label="Location Link (HTTPS)">
              <TextField id="ev-map" disabled={bookingStarted} value={locationLink} onChange={(v) => { setLocationLink(v); setIsDirty(true); }} placeholder="https://maps.google.com/..." />
            </FormField>

            <Checkbox
              checked={refundable}
              disabled={bookingStarted}
              onChange={(v) => { setRefundable(v); setIsDirty(true); }}
              label="Refundable Event Policy"
            />
          </section>

          {!bookingStarted && (
            <div style={{ display: 'flex', gap: 'var(--space-3)', justifyContent: 'flex-end' }}>
              <Button type="button" variant="secondary" onClick={() => requestLeave(cancelTarget)}>
                <span>Cancel</span>
              </Button>
              <Button type="submit" variant="primary" disabled={submitting}>
                <span>{submitting ? 'Saving...' : isEdit ? 'Save Event Changes' : 'Create Draft Event'}</span>
              </Button>
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard unsaved event changes?"
        description="You have unsaved changes on this event form. Leaving now will discard them."
        confirmLabel="Discard Changes"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
