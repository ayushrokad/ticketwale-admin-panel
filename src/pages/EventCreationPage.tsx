import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import { ImagePlus, Link2, MapPin, Save } from 'lucide-react'
import { OrganizerCreationLayout } from '@/components/layout/OrganizerCreationLayout'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canEditEvent } from '@/lib/permissions'

const DRAFT_STORAGE_KEY = 'ticketwale.createEvent.draft'

interface EventFormState {
  name: string
  description: string
  category: string
  eventStartsAt: string
  eventEndsAt: string
  bookingStartsAt: string
  bookingEndsAt: string
  venueName: string
  pinCode: string
  city: string
  state: string
  address: string
  locationLink: string
  refundPolicy: 'Refundable' | 'Non-refundable'
  galleryPreviewUrl: string
  mainPreviewUrl: string
}

const DEFAULT_FORM: EventFormState = {
  name: '',
  description: '',
  category: 'Sports',
  eventStartsAt: '2027-03-10T10:00',
  eventEndsAt: '2027-03-12T22:00',
  bookingStartsAt: '2027-01-15T10:00',
  bookingEndsAt: '2027-03-12T18:00',
  venueName: '',
  pinCode: '',
  city: '',
  state: '',
  address: '',
  locationLink: '',
  refundPolicy: 'Non-refundable',
  galleryPreviewUrl: '',
  mainPreviewUrl: '',
}

function toDatetimeLocal(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export function EventCreationPage() {
  const { eventId } = useParams<{ eventId?: string }>()
  const isEditMode = Boolean(eventId)
  const draftStorageKey = eventId
    ? `ticketwale.organizer.editEventDraft.${eventId}`
    : 'ticketwale.organizer.createEventDraft'
  const navigate = useNavigate()
  const location = useLocation()
  const { currentUser, events, createEvent, updateEvent } = useAppSession()

  const existingEvent = eventId ? events.find((e) => e.id === eventId) : undefined

  const [form, setForm] = useState<EventFormState>(() => {
    try {
      const saved = window.sessionStorage.getItem(draftStorageKey)
      if (saved) {
        return { ...DEFAULT_FORM, ...(JSON.parse(saved) as Partial<EventFormState>) }
      }
    } catch {
      // Ignore corrupted draft
    }
    if (isEditMode && existingEvent) {
      return {
        name: existingEvent.name,
        description: existingEvent.description,
        category: existingEvent.category,
        eventStartsAt: toDatetimeLocal(existingEvent.eventStartsAt),
        eventEndsAt: toDatetimeLocal(existingEvent.eventEndsAt),
        bookingStartsAt: toDatetimeLocal(existingEvent.bookingStartsAt),
        bookingEndsAt: toDatetimeLocal(existingEvent.bookingEndsAt),
        venueName: existingEvent.venueName,
        pinCode: existingEvent.pinCode,
        city: existingEvent.city,
        state: existingEvent.state,
        address: existingEvent.address,
        locationLink: existingEvent.locationLink,
        refundPolicy: existingEvent.refundPolicy,
        galleryPreviewUrl: existingEvent.galleryImageUrl || '',
        mainPreviewUrl: existingEvent.mainImageUrl || '',
      }
    }
    return DEFAULT_FORM
  })

  const [activeStepIndex, setActiveStepIndex] = useState(0)
  const [isDirty, setIsDirty] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [saveNotice, setSaveNotice] = useState<string | null>(null)

  useEffect(() => {
    const picked = (
      location.state as {
        pickedLocation?: {
          locationLink?: string
          address?: string
          city?: string
          state?: string
          pinCode?: string
        }
      } | null
    )?.pickedLocation
    if (picked) {
      setForm((prev) => ({
        ...prev,
        locationLink: picked.locationLink || prev.locationLink,
        address: picked.address || prev.address,
        city: picked.city || prev.city,
        state: picked.state || prev.state,
        pinCode: picked.pinCode || prev.pinCode,
      }))
      setIsDirty(true)
    }
  }, [location.state])

  useEffect(() => {
    if (isDirty) {
      try {
        window.sessionStorage.setItem(draftStorageKey, JSON.stringify(form))
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [form, isDirty, draftStorageKey])

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  if (!currentUser || currentUser.role !== 'ORGANIZER') {
    return (
      <OrganizerCreationLayout
        title="Unauthorized"
        backLabel="Back to Dashboard"
        backTo="/dashboard"
        activeStepIndex={0}
      >
        <StateBanner
          tone="error"
          title="Organizer Access Only"
          description="Only Organizer accounts can create or edit events."
        />
      </OrganizerCreationLayout>
    )
  }

  if (isEditMode && !existingEvent) {
    return (
      <OrganizerCreationLayout
        title="Event Not Found"
        backLabel="Back to Events"
        backTo="/events"
        activeStepIndex={0}
      >
        <StateBanner
          tone="error"
          title="Event could not be located"
          description="Return to the Events list and select an existing event."
        />
      </OrganizerCreationLayout>
    )
  }

  if (isEditMode && existingEvent && !canEditEvent(currentUser.role, existingEvent)) {
    return (
      <OrganizerCreationLayout
        title="Editing Locked"
        backLabel="Back to Event"
        backTo={`/events/${existingEvent.id}`}
        activeStepIndex={0}
      >
        <StateBanner
          tone="warning"
          title="Event editing is hidden after booking starts"
          description="Per Ticketwale rules, event details cannot be modified once the booking window has opened."
        />
      </OrganizerCreationLayout>
    )
  }

  const updateField = <K extends keyof EventFormState>(key: K, value: EventFormState[K]) => {
    setIsDirty(true)
    setSaveNotice(null)
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleImagePick = (
    key: 'galleryPreviewUrl' | 'mainPreviewUrl',
    file: File | undefined
  ) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Selected image exceeds the 5 MB maximum limit.')
      return
    }
    setFormError(null)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateField(key, reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const validateForm = (): string | null => {
    if (!form.name.trim()) return 'Event name is required.'
    if (!form.venueName.trim()) return 'Venue name is required.'
    if (!form.city.trim() || !form.state.trim()) return 'City and State are required.'

    const evtStartMs = new Date(form.eventStartsAt).getTime()
    const evtEndMs = new Date(form.eventEndsAt).getTime()
    const bookStartMs = new Date(form.bookingStartsAt).getTime()
    const bookEndMs = new Date(form.bookingEndsAt).getTime()

    if (Number.isNaN(evtStartMs) || Number.isNaN(evtEndMs)) {
      return 'Valid event start and end dates are required.'
    }
    if (evtEndMs < evtStartMs) {
      return 'Event ending date must be on or after the event starting date.'
    }
    if (Number.isNaN(bookStartMs) || Number.isNaN(bookEndMs)) {
      return 'Valid booking start and end dates are required.'
    }
    if (bookEndMs < bookStartMs) {
      return 'Booking end date must be on or after the booking start date.'
    }
    return null
  }

  const handleSubmit = async (redirectToZones: boolean) => {
    setFormError(null)
    const validationError = validateForm()
    if (validationError) {
      setFormError(validationError)
      return
    }

    setSubmitting(true)
    if (isEditMode && existingEvent) {
      const res = await updateEvent(existingEvent.id, {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        eventStartsAt: new Date(form.eventStartsAt).toISOString(),
        eventEndsAt: new Date(form.eventEndsAt).toISOString(),
        bookingStartsAt: new Date(form.bookingStartsAt).toISOString(),
        bookingEndsAt: new Date(form.bookingEndsAt).toISOString(),
        venueName: form.venueName.trim(),
        pinCode: form.pinCode.trim(),
        city: form.city.trim(),
        state: form.state.trim(),
        address: form.address.trim(),
        locationLink: form.locationLink.trim(),
        refundPolicy: form.refundPolicy,
        mainImageUrl: form.mainPreviewUrl || undefined,
        galleryImageUrl: form.galleryPreviewUrl || undefined,
      })
      setSubmitting(false)
      if (!res.ok) {
        setFormError(res.error ?? 'Could not save event updates.')
        return
      }
      setIsDirty(false)
      navigate(`/events/${existingEvent.id}`)
      return
    }

    const res = await createEvent({
      name: form.name,
      description: form.description,
      category: form.category,
      eventStartsAt: new Date(form.eventStartsAt).toISOString(),
      eventEndsAt: new Date(form.eventEndsAt).toISOString(),
      bookingStartsAt: new Date(form.bookingStartsAt).toISOString(),
      bookingEndsAt: new Date(form.bookingEndsAt).toISOString(),
      venueName: form.venueName,
      pinCode: form.pinCode,
      city: form.city,
      state: form.state,
      address: form.address,
      locationLink: form.locationLink,
      refundPolicy: form.refundPolicy,
      mainImageUrl: form.mainPreviewUrl || undefined,
      galleryImageUrl: form.galleryPreviewUrl || undefined,
    })
    setSubmitting(false)

    if (!res.ok || !res.event) {
      setFormError(res.error ?? 'Failed to create draft event.')
      return
    }

    window.sessionStorage.removeItem(draftStorageKey)
    window.sessionStorage.removeItem(DRAFT_STORAGE_KEY)
    setIsDirty(false)

    if (redirectToZones) {
      navigate(`/events/${res.event.id}/zones/create`)
    } else {
      setSaveNotice(`Draft "${res.event.name}" saved.`)
      navigate(`/events/${res.event.id}`)
    }
  }

  const scrollToSection = (stepId: string, index: number) => {
    setActiveStepIndex(index)
    const el = document.getElementById(`section-${stepId}`)
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <OrganizerCreationLayout
      title={isEditMode ? 'Edit Event' : 'Create Event'}
      subtitle={
        isEditMode
          ? `Updating ${existingEvent?.name}`
          : 'Set up your event details, schedule, venue, and refund policy before adding zones.'
      }
      backLabel={isEditMode ? 'Back to Event' : 'Back to Events'}
      backTo={isEditMode && existingEvent ? `/events/${existingEvent.id}` : '/events'}
      activeStepIndex={activeStepIndex}
      onSelectStep={(step, idx) => scrollToSection(step.id, idx)}
      hasUnsavedChanges={isDirty}
      headerActions={
        !isEditMode ? (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={submitting}
            onClick={() => void handleSubmit(false)}
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft
          </Button>
        ) : null
      }
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              navigate(isEditMode && existingEvent ? `/events/${existingEvent.id}` : '/events')
            }
          >
            Cancel
          </Button>
          <Button type="button" size="lg" disabled={submitting} onClick={() => void handleSubmit(true)}>
            {submitting
              ? 'Saving...'
              : isEditMode
                ? 'Save Changes'
                : 'Save & Continue to Zones'}
          </Button>
        </>
      }
    >
      {formError ? <StateBanner tone="error" title={formError} /> : null}
      {saveNotice ? <StateBanner tone="success" title={saveNotice} /> : null}

      <form
        onSubmit={(e) => {
          e.preventDefault()
          handleSubmit(true)
        }}
        className="space-y-8 pb-6"
      >
        {/* 1. Basic Information */}
        <section
          id="section-basic"
          onFocus={() => setActiveStepIndex(0)}
          className="space-y-5 border-b border-tw-border pb-8 scroll-mt-36"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
              1. Basic Information
            </h2>
            <p className="text-xs text-tw-ink-muted">
              Event artwork (Max 5 MB), title, description, and category.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="sm:col-span-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-tw-border-strong bg-white p-5 text-center transition-colors hover:border-tw-charcoal">
              {form.galleryPreviewUrl ? (
                <img
                  src={form.galleryPreviewUrl}
                  alt="Gallery preview"
                  className="h-28 w-full rounded-xl object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="h-6 w-6 text-tw-ink-muted" />
                  <span className="mt-2 text-xs font-semibold text-tw-ink">Gallery image</span>
                  <span className="mt-0.5 text-[11px] text-tw-ink-muted">
                    Landscape 16:9 &bull; Max 5 MB
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleImagePick('galleryPreviewUrl', e.target.files?.[0])}
              />
            </label>

            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-tw-border-strong bg-white p-5 text-center transition-colors hover:border-tw-charcoal">
              {form.mainPreviewUrl ? (
                <img
                  src={form.mainPreviewUrl}
                  alt="Main portrait preview"
                  className="h-28 w-24 rounded-xl object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="h-6 w-6 text-tw-ink-muted" />
                  <span className="mt-2 text-xs font-semibold text-tw-ink">Main image</span>
                  <span className="mt-0.5 text-[11px] text-tw-ink-muted">
                    Portrait 4:5 &bull; Max 5 MB
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleImagePick('mainPreviewUrl', e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Label htmlFor="create-evt-name">Event name *</Label>
              <Input
                id="create-evt-name"
                placeholder="Enter event name"
                value={form.name}
                onChange={(e) => updateField('name', e.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="create-evt-cat">Event category *</Label>
              <select
                id="create-evt-cat"
                value={form.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tw-lime"
              >
                <option value="Sports">Sports</option>
                <option value="Music">Music</option>
                <option value="Conference">Conference</option>
                <option value="Festival">Festival</option>
                <option value="Comedy">Comedy</option>
              </select>
            </div>
          </div>

          <div>
            <Label htmlFor="create-evt-desc">Description</Label>
            <Textarea
              id="create-evt-desc"
              placeholder="Tell people what your event is about..."
              value={form.description}
              onChange={(e) => updateField('description', e.target.value)}
            />
          </div>
        </section>

        {/* 2. Event Schedule */}
        <section
          id="section-schedule"
          onFocus={() => setActiveStepIndex(1)}
          className="space-y-5 border-b border-tw-border pb-8 scroll-mt-36"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
              2. Event Schedule
            </h2>
            <p className="text-xs text-tw-ink-muted">
              Zones and ticket categories automatically inherit this booking window.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="create-evt-start">Event starting date *</Label>
              <Input
                id="create-evt-start"
                type="datetime-local"
                value={form.eventStartsAt}
                onChange={(e) => updateField('eventStartsAt', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-evt-end">Event ending date *</Label>
              <Input
                id="create-evt-end"
                type="datetime-local"
                value={form.eventEndsAt}
                onChange={(e) => updateField('eventEndsAt', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-book-start">Booking starts from *</Label>
              <Input
                id="create-book-start"
                type="datetime-local"
                value={form.bookingStartsAt}
                onChange={(e) => updateField('bookingStartsAt', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-book-end">Booking ends on *</Label>
              <Input
                id="create-book-end"
                type="datetime-local"
                value={form.bookingEndsAt}
                onChange={(e) => updateField('bookingEndsAt', e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 3. Venue Details */}
        <section
          id="section-venue"
          onFocus={() => setActiveStepIndex(2)}
          className="space-y-5 border-b border-tw-border pb-8 scroll-mt-36"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
              3. Venue Details
            </h2>
            <p className="text-xs text-tw-ink-muted">
              Location metadata displayed to attendees and gate staff.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="create-venue-name">Venue name *</Label>
              <Input
                id="create-venue-name"
                placeholder="Enter venue name"
                value={form.venueName}
                onChange={(e) => updateField('venueName', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-pin">PIN code</Label>
              <Input
                id="create-pin"
                placeholder="Enter PIN code"
                value={form.pinCode}
                onChange={(e) => updateField('pinCode', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-city">City *</Label>
              <Input
                id="create-city"
                placeholder="Enter city"
                value={form.city}
                onChange={(e) => updateField('city', e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="create-state">State *</Label>
              <Input
                id="create-state"
                placeholder="Enter state"
                value={form.state}
                onChange={(e) => updateField('state', e.target.value)}
              />
            </div>
          </div>

          <div>
            <Label htmlFor="create-address">Address</Label>
            <Input
              id="create-address"
              placeholder="Enter full street address"
              value={form.address}
              onChange={(e) => updateField('address', e.target.value)}
            />
          </div>

          <div>
            <Label htmlFor="create-loc-link">Location link (HTTPS)</Label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative flex-1">
                <Link2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
                <Input
                  id="create-loc-link"
                  type="url"
                  placeholder="https://www.openstreetmap.org/..."
                  className="pl-10"
                  value={form.locationLink}
                  onChange={(e) => updateField('locationLink', e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  try {
                    window.sessionStorage.setItem(draftStorageKey, JSON.stringify(form))
                  } catch {
                    // Ignore storage quota error
                  }
                  navigate(isEditMode && eventId ? `/events/${eventId}/edit/location` : '/events/create/location')
                }}
              >
                <MapPin className="h-4 w-4" />
                Pick on Map
              </Button>
            </div>
          </div>
        </section>

        {/* 4. Refund Policy */}
        <section
          id="section-refund"
          onFocus={() => setActiveStepIndex(3)}
          className="space-y-4 scroll-mt-36"
        >
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
              4. Refund Policy
            </h2>
            <p className="text-xs text-tw-ink-muted">
              Choose whether ticket bookings for this event are refundable.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {(['Refundable', 'Non-refundable'] as const).map((policy) => (
              <label
                key={policy}
                className={`flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3.5 text-sm font-semibold transition-colors ${
                  form.refundPolicy === policy
                    ? 'border-tw-charcoal bg-white text-tw-ink ring-2 ring-tw-lime/60'
                    : 'border-tw-border bg-white/80 text-tw-ink-muted hover:bg-white'
                }`}
              >
                <span>{policy}</span>
                <input
                  type="radio"
                  name="create-refund-policy"
                  checked={form.refundPolicy === policy}
                  onChange={() => updateField('refundPolicy', policy)}
                  className="h-4 w-4 accent-neutral-900"
                />
              </label>
            ))}
          </div>
        </section>
      </form>
    </OrganizerCreationLayout>
  )
}
