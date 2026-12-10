import React, { useEffect, useState } from 'react';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { FormField } from '../../../components/ui/FormField';
import { ImageUploadField } from '../../../components/ui/ImageUploadField';
import { PageHeader } from '../../../components/ui/PageHeader';
import { LoadingSkeleton } from '../../../components/ui/StateViews';
import { NumberField, SelectField, TextField } from '../../../components/ui/controls';
import { getOrganizerEventOne } from '../../../services/organizer/eventApi';
import {
  createEventZone,
  getEventZones,
  getZoneOne,
  normalizeOrganizerMediaUrl,
  updateEventZone,
  uploadZoneImage,
} from '../../../services/organizer/zoneApi';
import type { EventZoneRecord, OrganizerEventRecord, TicketCategoryItem } from '../../../types/organizer';
import { useOrganizerAuth } from '../auth/OrganizerAuthContext';
import { OrganizerStatusAlert } from '../components/OrganizerSessionAlert';
import { useUnsavedGuard } from '../hooks/useUnsavedGuard';

const MAX_ZONE_IMG_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function CreateEditZonePage({
  baseUrlOverride,
  fetchImpl,
}: {
  baseUrlOverride?: string;
  fetchImpl?: typeof fetch;
}) {
  const { eventId = '', zoneId } = useParams();
  const isEdit = Boolean(zoneId);
  const { token } = useOrganizerAuth();
  const navigate = useNavigate();

  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [loadError, setLoadError] = useState('');
  const [isUnauthorized, setIsUnauthorized] = useState(false);

  const [eventName, setEventName] = useState('Event');
  const [bookingStarted, setBookingStarted] = useState(false);
  const [soldCount, setSoldCount] = useState(0);

  const [zoneName, setZoneName] = useState('');
  const [zoneDesc, setZoneDesc] = useState('');
  const [totalCapacity, setTotalCapacity] = useState('100');
  const [existingImgUrl, setExistingImgUrl] = useState('');
  const [zoneImageFile, setZoneImageFile] = useState<File | null>(null);
  const [categories, setCategories] = useState<TicketCategoryItem[]>([
    { name: 'General', ticketType: 'Standard', price: 499, personsPerTicket: 1, totalQuantity: 100, status: 'active' },
  ]);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (!eventId) {
      setLoadStatus('error');
      setLoadError('Parent event context is missing.');
      return;
    }
    let cancelled = false;
    setLoadStatus('loading');
    void (async () => {
      const evRes = await getOrganizerEventOne(eventId, { token, baseUrlOverride, fetchImpl });
      if (cancelled) return;
      if (!evRes.ok) {
        setLoadStatus('error');
        setLoadError(evRes.message);
        setIsUnauthorized(Boolean(evRes.isUnauthorized));
        return;
      }
      const evRaw = evRes.data as Record<string, unknown> | undefined;
      const ev =
        (evRaw?.data as OrganizerEventRecord | undefined) ??
        (evRaw?.event as OrganizerEventRecord | undefined) ??
        (evRaw && 'id' in evRaw ? (evRaw as unknown as OrganizerEventRecord) : null);

      setEventName(ev?.name ?? 'Event');
      const bookingDatePassed =
        Boolean(ev?.bookingStartDate) && Date.now() >= new Date(ev?.bookingStartDate as string).getTime();

      const allZonesRes = await getEventZones(eventId, { token, baseUrlOverride, fetchImpl });
      const zonesList = allZonesRes.ok ? allZonesRes.data?.data ?? allZonesRes.data?.zones ?? [] : [];
      const evHasSales = (ev?.ticketsSold ?? 0) > 0 || (Array.isArray(zonesList) && zonesList.some((z) => z.ticketsSold > 0));
      setBookingStarted(bookingDatePassed || evHasSales);

      if (isEdit && zoneId) {
        const oneRes = await getZoneOne(zoneId, { token, baseUrlOverride, fetchImpl });
        let zn: EventZoneRecord | null = null;
        if (oneRes.ok) {
          const zRaw = oneRes.data as Record<string, unknown> | undefined;
          zn =
            (zRaw?.data as EventZoneRecord | undefined) ??
            (zRaw?.zone as EventZoneRecord | undefined) ??
            (zRaw && 'id' in zRaw ? (zRaw as unknown as EventZoneRecord) : null);
        }
        if (!zn && Array.isArray(zonesList)) {
          zn = zonesList.find((item) => item.id === zoneId) ?? null;
        }
        if (!zn) {
          setLoadStatus('error');
          setLoadError('Requested zone could not be found for this event.');
          return;
        }
        setZoneName(zn.name);
        setZoneDesc(zn.description ?? '');
        setTotalCapacity(String(zn.totalCapacity));
        setSoldCount(zn.ticketsSold ?? 0);
        setExistingImgUrl(zn.imageUrl ?? '');
        if (zn.categories?.length) {
          setCategories(zn.categories);
        }
      }
      setIsDirty(false);
      setLoadStatus('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, [eventId, isEdit, zoneId, token, baseUrlOverride, fetchImpl]);

  const returnPath = `/organizer/events/${eventId}`;
  const { confirmLeaveOpen, requestLeave, confirmLeave, cancelLeave } = useUnsavedGuard(
    isDirty && !saving && !bookingStarted
  );

  function addCategoryRow() {
    setCategories((prev) => [
      ...prev,
      { name: '', ticketType: 'VIP', price: 999, personsPerTicket: 1, totalQuantity: 50, status: 'active' },
    ]);
    setIsDirty(true);
  }

  function updateCategory(index: number, patch: Partial<TicketCategoryItem>) {
    setCategories((prev) => prev.map((cat, idx) => (idx === index ? { ...cat, ...patch } : cat)));
    setIsDirty(true);
  }

  function removeCategory(index: number) {
    if (categories.length <= 1) return;
    setCategories((prev) => prev.filter((_, idx) => idx !== index));
    setIsDirty(true);
  }

  const categorySum = categories.reduce((acc, c) => acc + Number(c.totalQuantity || 0), 0);
  const capNum = Number(totalCapacity || 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (saving || bookingStarted) return;

    if (!zoneName.trim() || !Number.isFinite(capNum) || capNum <= 0) {
      setFormError('Zone name and a valid positive capacity are required.');
      return;
    }
    if (isEdit && capNum < soldCount) {
      setFormError(`Capacity (${capNum}) cannot be less than tickets already sold (${soldCount}).`);
      return;
    }
    if (categorySum > capNum) {
      setFormError(`Combined ticket category quantities (${categorySum}) exceed zone capacity (${capNum}).`);
      return;
    }
    if (
      categories.some(
        (c) =>
          !c.name.trim() ||
          c.price < 0 ||
          c.totalQuantity <= 0 ||
          !Number.isFinite(c.personsPerTicket) ||
          c.personsPerTicket <= 0
      )
    ) {
      setFormError('Each ticket category requires a valid name, price, positive quantity, and persons per ticket (>= 1).');
      return;
    }
    if (zoneImageFile) {
      if (!ALLOWED_TYPES.includes(zoneImageFile.type)) {
        setFormError('Zone image must be JPG, PNG, or WebP.');
        return;
      }
      if (zoneImageFile.size > MAX_ZONE_IMG_BYTES) {
        setFormError('Zone image must not exceed 5 MB.');
        return;
      }
    }

    setFormError('');
    setSaving(true);
    try {
      let imageUrl = existingImgUrl || undefined;
      if (zoneImageFile) {
        const up = await uploadZoneImage(zoneImageFile, { token, baseUrlOverride, fetchImpl });
        if (!up.ok) {
          setFormError(`Zone image upload failed: ${up.message}`);
          return;
        }
        imageUrl = up.data?.url ?? up.data?.fileUrl ?? up.data?.data?.url;
      }

      const res =
        isEdit && zoneId
          ? await updateEventZone(
              zoneId,
              {
                name: zoneName.trim(),
                description: zoneDesc.trim(),
                totalCapacity: capNum,
                categories,
                ...(imageUrl ? { imageUrl } : {}),
              },
              { token, baseUrlOverride, fetchImpl }
            )
          : await createEventZone(
              {
                eventId,
                name: zoneName.trim(),
                description: zoneDesc.trim(),
                totalCapacity: capNum,
                categories,
                ...(imageUrl ? { imageUrl } : {}),
              },
              { token, baseUrlOverride, fetchImpl }
            );

      if (!res.ok) {
        setFormError(res.message);
        return;
      }

      setIsDirty(false);
      navigate(returnPath, { replace: true });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="tab-content-stack">
      <PageHeader
        breadcrumbs={[
          { label: 'Events', to: '/organizer/events' },
          { label: eventName, to: returnPath },
          { label: isEdit ? 'Edit Zone' : 'Create Zone' },
        ]}
        title={isEdit ? 'Edit Zone & Ticket Categories' : 'Create Zone & Ticket Categories'}
        subtitle={`Configure seating capacity and priced ticket tiers for ${eventName}.`}
        secondaryActions={
          <Button variant="secondary" onClick={() => requestLeave(returnPath)}>
            <span>Back to Event</span>
          </Button>
        }
      />

      {loadStatus === 'loading' && (
        <div className="tw-card"><LoadingSkeleton lines={5} /></div>
      )}

      {loadStatus === 'error' && (
        <OrganizerStatusAlert
          status="error"
          title="Unable to Load Zone Configuration"
          message={loadError}
          isUnauthorized={isUnauthorized}
        />
      )}

      {loadStatus === 'ready' && bookingStarted && (
        <div role="status" className="tw-card" style={{ borderColor: 'var(--status-warning-border)', background: 'var(--status-warning-bg)', maxWidth: 840 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', color: 'var(--status-warning-text)' }}>
            <Lock size={16} strokeWidth={1.75} aria-hidden="true" />
            <strong className="type-callout">Zone Configuration Locked</strong>
          </div>
          <p className="type-footnote" style={{ margin: '6px 0 12px' }}>
            Ticket bookings have already opened for {eventName}. Zones cannot be modified after ticket sales begin.
          </p>
          <Button variant="secondary" onClick={() => navigate(returnPath)}>
            <span>Return to Event Details</span>
          </Button>
        </div>
      )}

      {loadStatus === 'ready' && (
        <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)', maxWidth: 860 }}>
          {formError && (
            <div role="alert" className="auth-alert is-error">
              <span className="type-footnote">{formError}</span>
            </div>
          )}

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h2 className="type-headline">1. Zone Capacity &amp; Setup</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--space-3)' }}>
              <FormField id="zone-name" label="Zone Name" required>
                <TextField id="zone-name" disabled={bookingStarted} value={zoneName} onChange={(v) => { setZoneName(v); setIsDirty(true); }} placeholder="VIP Lounge" />
              </FormField>
              <FormField id="zone-cap" label="Total Zone Capacity" required hint={`Allocated across tiers: ${categorySum} / ${capNum || 0}`}>
                <NumberField id="zone-cap" disabled={bookingStarted} min={1} value={totalCapacity} onChange={(v) => { setTotalCapacity(v); setIsDirty(true); }} />
              </FormField>
            </div>
            <FormField id="zone-desc" label="Zone Description">
              <TextField id="zone-desc" disabled={bookingStarted} value={zoneDesc} onChange={(v) => { setZoneDesc(v); setIsDirty(true); }} placeholder="Elevated viewing deck, separate entry gate" />
            </FormField>
            <ImageUploadField
              id="zone-img"
              label="Zone Map / Banner Image (16:9, max 5MB)"
              purpose="zone_image"
              disabled={bookingStarted}
              existingImageUrl={existingImgUrl ? normalizeOrganizerMediaUrl(existingImgUrl, baseUrlOverride) : undefined}
              stagedFile={zoneImageFile}
              onFileChange={(file) => {
                setZoneImageFile(file);
                setIsDirty(true);
              }}
            />
          </section>

          <section className="tw-card" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              <div>
                <h2 className="type-headline">2. Ticket Categories</h2>
                <p className="type-caption" style={{ color: 'var(--text-secondary)', marginTop: 2 }}>
                  Combined category quantity ({categorySum}) must not exceed zone capacity ({capNum || 0}).
                </p>
              </div>
              {!bookingStarted && (
                <Button type="button" variant="secondary" onClick={addCategoryRow}>
                  <Plus size={14} strokeWidth={1.5} aria-hidden="true" />
                  <span>Add Category</span>
                </Button>
              )}
            </div>

            {categories.map((cat, idx) => (
              <div
                key={idx}
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                  gap: 'var(--space-3)',
                  padding: 'var(--space-3)',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--separator)',
                  background: 'var(--bg-canvas)',
                  alignItems: 'end',
                }}
              >
                <FormField id={`cat-name-${idx}`} label="Category Name" required>
                  <TextField
                    id={`cat-name-${idx}`}
                    disabled={bookingStarted}
                    value={cat.name}
                    onChange={(v) => updateCategory(idx, { name: v })}
                    placeholder="Early Bird"
                  />
                </FormField>
                <FormField id={`cat-type-${idx}`} label="Ticket Type">
                  <SelectField
                    ariaLabel={`Ticket type ${idx + 1}`}
                    disabled={bookingStarted}
                    searchable={false}
                    value={cat.ticketType}
                    onChange={(v) => updateCategory(idx, { ticketType: v })}
                    options={[
                      { value: 'General', label: 'General' },
                      { value: 'Standard', label: 'Standard' },
                      { value: 'VIP', label: 'VIP' },
                      { value: 'Couple', label: 'Couple / Group' },
                      { value: 'Pass', label: 'Festival Pass' },
                    ]}
                  />
                </FormField>
                <FormField id={`cat-price-${idx}`} label="Price (INR)" required>
                  <NumberField
                    id={`cat-price-${idx}`}
                    disabled={bookingStarted}
                    min={0}
                    allowDecimal
                    value={String(cat.price)}
                    onChange={(v) => updateCategory(idx, { price: Number(v || 0) })}
                  />
                </FormField>
                <FormField id={`cat-qty-${idx}`} label="Quantity" required>
                  <NumberField
                    id={`cat-qty-${idx}`}
                    disabled={bookingStarted}
                    min={1}
                    value={String(cat.totalQuantity)}
                    onChange={(v) => updateCategory(idx, { totalQuantity: Number(v || 0) })}
                  />
                </FormField>
                <FormField id={`cat-persons-${idx}`} label="Persons / Ticket" required>
                  <NumberField
                    id={`cat-persons-${idx}`}
                    disabled={bookingStarted}
                    min={1}
                    value={String(cat.personsPerTicket || 1)}
                    onChange={(v) => updateCategory(idx, { personsPerTicket: Number(v || 1) })}
                  />
                </FormField>
                {!bookingStarted && (
                  <Button
                    type="button"
                    variant="destructive-outline"
                    disabled={categories.length <= 1}
                    onClick={() => removeCategory(idx)}
                  >
                    <Trash2 size={14} strokeWidth={1.5} aria-hidden="true" />
                    <span>Remove</span>
                  </Button>
                )}
              </div>
            ))}
          </section>

          {!bookingStarted && (
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <Button type="button" variant="secondary" onClick={() => requestLeave(returnPath)}>
                <span>Cancel</span>
              </Button>
              <Button type="submit" variant="primary" disabled={saving}>
                <span>{saving ? 'Saving Zone...' : isEdit ? 'Save Zone Changes' : 'Create Zone'}</span>
              </Button>
            </div>
          )}
        </form>
      )}

      <ConfirmDialog
        open={confirmLeaveOpen}
        title="Discard unsaved zone changes?"
        description="Leaving this page now will discard your edits to this zone and its ticket tiers."
        confirmLabel="Discard Changes"
        destructive
        auditNote=""
        onConfirm={confirmLeave}
        onCancel={cancelLeave}
      />
    </div>
  );
}
