import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus } from 'lucide-react'
import {
  createEmptyCategoryDraft,
  TicketCategoryForm,
  type TicketCategoryDraft,
} from '@/components/creation/TicketCategoryForm'
import { OrganizerCreationLayout } from '@/components/layout/OrganizerCreationLayout'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canCreateZoneForEvent } from '@/lib/permissions'

interface ZoneDraftState {
  name: string
  description: string
  capacity: string
  mode: 'single' | 'multiple'
  categories: TicketCategoryDraft[]
  imagePreviewUrl: string
}

const DEFAULT_ZONE_DRAFT: ZoneDraftState = {
  name: '',
  description: '',
  capacity: '',
  mode: 'single',
  categories: [createEmptyCategoryDraft()],
  imagePreviewUrl: '',
}

export function ZoneCreationPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { currentUser, events, createZoneWithCategories, backendConfigured } = useAppSession()

  const event = eventId ? events.find((e) => e.id === eventId) : undefined
  const storageKey = eventId ? `ticketwale.createZone.draft.${eventId}` : ''

  const [draft, setDraft] = useState<ZoneDraftState>(() => {
    if (!storageKey) return DEFAULT_ZONE_DRAFT
    try {
      const saved = window.sessionStorage.getItem(storageKey)
      if (saved) return { ...DEFAULT_ZONE_DRAFT, ...(JSON.parse(saved) as Partial<ZoneDraftState>) }
    } catch {
      // Ignore invalid draft
    }
    return DEFAULT_ZONE_DRAFT
  })

  const [imageFile, setImageFile] = useState<File | undefined>(undefined)
  const [isDirty, setIsDirty] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [zoneError, setZoneError] = useState<string | null>(null)

  useEffect(() => {
    if (storageKey && isDirty) {
      try {
        window.sessionStorage.setItem(storageKey, JSON.stringify(draft))
      } catch {
        // Ignore storage error
      }
    }
  }, [draft, storageKey, isDirty])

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
        backLabel="Back to Events"
        backTo="/events"
        activeStepIndex={4}
      >
        <StateBanner
          tone="error"
          title="Organizer Access Only"
          description="Only authorized Organizer accounts can configure zones in this workspace."
        />
      </OrganizerCreationLayout>
    )
  }

  if (!event) {
    return (
      <OrganizerCreationLayout
        title="Event Not Found"
        backLabel="Back to Events"
        backTo="/events"
        activeStepIndex={4}
      >
        <StateBanner
          tone="error"
          title="Parent event not found"
          description="Select an existing event from Events to configure its zones."
        />
      </OrganizerCreationLayout>
    )
  }

  if (!canCreateZoneForEvent(currentUser.role, event)) {
    return (
      <OrganizerCreationLayout
        title="Create Zone"
        subtitle={event.name}
        backLabel="Back to Event"
        backTo={`/events/${event.id}`}
        activeStepIndex={4}
      >
        <StateBanner
          tone="warning"
          title="Zone creation disabled after booking starts"
          description="Per Ticketwale rules, new zones cannot be added once event ticket booking has started."
        />
      </OrganizerCreationLayout>
    )
  }

  const updateDraft = <K extends keyof ZoneDraftState>(key: K, value: ZoneDraftState[K]) => {
    setIsDirty(true)
    setDraft((prev) => ({ ...prev, [key]: value }))
  }

  const handleZoneImage = (file: File | undefined) => {
    if (!file) return
    if (file.size > 5 * 1024 * 1024) {
      setZoneError('Zone image exceeds the 5 MB limit.')
      return
    }
    setZoneError(null)
    setImageFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraft('imagePreviewUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    setZoneError(null)
    const cap = Number(draft.capacity)
    if (!draft.name.trim()) {
      setZoneError('Zone name is required.')
      return
    }
    if (!Number.isFinite(cap) || cap <= 0) {
      setZoneError('Total capacity must be greater than 0.')
      return
    }

    const activeCategories =
      draft.mode === 'single' ? [draft.categories[0]] : draft.categories

    for (let i = 0; i < activeCategories.length; i++) {
      const cat = activeCategories[i]
      if (!cat.name.trim()) {
        setZoneError(`Category ${i + 1}: Category name is required.`)
        return
      }
      if (!Number.isFinite(Number(cat.totalQuantity)) || Number(cat.totalQuantity) <= 0) {
        setZoneError(`Category ${i + 1}: Total quantity must be greater than 0.`)
        return
      }
      if (!Number.isFinite(Number(cat.price)) || Number(cat.price) < 0) {
        setZoneError(`Category ${i + 1}: Price must be 0 or greater.`)
        return
      }
    }

    setSubmitting(true)
    const res = await createZoneWithCategories({
      eventId: event.id,
      name: draft.name,
      description: draft.description,
      imageUrl: backendConfigured ? undefined : draft.imagePreviewUrl || undefined,
      imageFile,
      capacity: cap,
      categories: activeCategories.map((c) => ({
        name: c.name.trim(),
        ticketType: c.ticketType,
        description: c.description.trim(),
        price: Number(c.price) || 0,
        personsPerTicket: Math.max(1, Number(c.personsPerTicket) || 1),
        totalQuantity: Number(c.totalQuantity),
        isActive: c.isActive,
      })),
    })
    setSubmitting(false)

    if (!res.ok) {
      setZoneError(res.error ?? 'Failed to create zone.')
      return
    }

    if (storageKey) {
      window.sessionStorage.removeItem(storageKey)
    }
    setIsDirty(false)
    navigate(`/events/${event.id}`)
  }

  return (
    <OrganizerCreationLayout
      title="Create Zone"
      subtitle={`Event: ${event.name} (${event.zonesCount} existing zone${event.zonesCount === 1 ? '' : 's'})`}
      backLabel="Back to Event"
      backTo={`/events/${event.id}`}
      activeStepIndex={4}
      hasUnsavedChanges={isDirty}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={() => navigate(`/events/${event.id}`)}
          >
            Cancel
          </Button>
          <Button type="button" size="lg" disabled={submitting} onClick={() => void handleSubmit()}>
            {submitting ? 'Creating...' : 'Create Zone'}
          </Button>
        </>
      }
    >
      {zoneError ? <StateBanner tone="error" title={zoneError} /> : null}

      <div className="space-y-8 pb-6">
        {/* Zone Information */}
        <section className="space-y-5 border-b border-tw-border pb-8">
          <div>
            <h2 className="text-sm font-bold uppercase tracking-wide text-tw-ink">
              Zone Information
            </h2>
            <p className="text-xs text-tw-ink-muted">
              Define the seating or standing area and its maximum attendee capacity.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-tw-border-strong bg-white p-5 text-center transition-colors hover:border-tw-charcoal">
              {draft.imagePreviewUrl ? (
                <img
                  src={draft.imagePreviewUrl}
                  alt="Zone preview"
                  className="h-28 w-28 rounded-xl object-cover"
                />
              ) : (
                <>
                  <ImagePlus className="h-6 w-6 text-tw-ink-muted" />
                  <span className="mt-2 text-xs font-semibold text-tw-ink">
                    Add Zone image
                  </span>
                  <span className="mt-0.5 text-[11px] text-tw-ink-muted">
                    Square image &bull; Max 5 MB
                  </span>
                </>
              )}
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(e) => handleZoneImage(e.target.files?.[0])}
              />
            </label>

            <div className="sm:col-span-2 space-y-4">
              <div>
                <Label htmlFor="zone-name-input">Zone name *</Label>
                <Input
                  id="zone-name-input"
                  placeholder="e.g., Zone A - VIP Pavilion"
                  value={draft.name}
                  onChange={(e) => updateDraft('name', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="zone-capacity-input">Total capacity *</Label>
                <Input
                  id="zone-capacity-input"
                  type="number"
                  min={1}
                  placeholder="Enter zone capacity"
                  value={draft.capacity}
                  onChange={(e) => updateDraft('capacity', e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <Label htmlFor="zone-desc-input">Zone description</Label>
            <Textarea
              id="zone-desc-input"
              placeholder="Enter zone description"
              value={draft.description}
              onChange={(e) => updateDraft('description', e.target.value)}
            />
          </div>
        </section>

        {/* Ticket Category Setup */}
        <TicketCategoryForm
          mode={draft.mode}
          onModeChange={(mode) => updateDraft('mode', mode)}
          categories={draft.categories}
          onChange={(categories) => updateDraft('categories', categories)}
          bookingStartsAt={event.bookingStartsAt}
          bookingEndsAt={event.bookingEndsAt}
          zoneCapacity={Number(draft.capacity) || 0}
        />
      </div>
    </OrganizerCreationLayout>
  )
}
