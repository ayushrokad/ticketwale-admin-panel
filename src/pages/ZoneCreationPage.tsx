import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ImagePlus } from 'lucide-react'
import { OrganizerCreationLayout } from '@/components/layout/OrganizerCreationLayout'
import {
  TicketCategoryForm,
  createEmptyCategoryDraft,
  type TicketCategoryDraft,
} from '@/components/creation/TicketCategoryForm'
import { StateBanner } from '@/components/shared/StateBanner'
import { Button } from '@/components/ui/button'
import { Input, Label, Textarea } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canCreateZoneForEvent } from '@/lib/permissions'

interface ZoneDraftState {
  imagePreviewUrl: string
  name: string
  description: string
  capacity: string
  mode: 'single' | 'multiple'
  categories: TicketCategoryDraft[]
}

const DEFAULT_ZONE_DRAFT: ZoneDraftState = {
  imagePreviewUrl: '',
  name: '',
  description: '',
  capacity: '',
  mode: 'single',
  categories: [createEmptyCategoryDraft()],
}

function toDatetimeLocal(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

/**
 * Page 7 — Create Zone (/events/:eventId/zones/create) & Edit Zone (/events/:eventId/zones/:zoneId/edit).
 * Preserves the dedicated full-page OrganizerCreationLayout while supporting preloaded zone & category editing.
 */
export function ZoneCreationPage() {
  const { eventId, zoneId } = useParams<{ eventId: string; zoneId?: string }>()
  const isEditMode = Boolean(zoneId)
  const navigate = useNavigate()
  const { currentUser, events, zones, createZoneWithCategories, updateZone } = useAppSession()

  const event = events.find((e) => e.id === eventId)
  const existingZone = zoneId ? zones.find((z) => z.id === zoneId && z.eventId === eventId) : undefined
  const storageKey = event && !isEditMode ? `ticketwale.createZone.${event.id}` : null

  const [draft, setDraft] = useState<ZoneDraftState>(() => {
    if (isEditMode && existingZone) {
      return {
        imagePreviewUrl: existingZone.imageUrl || '',
        name: existingZone.name,
        description: existingZone.description,
        capacity: String(existingZone.capacity),
        mode: existingZone.categories.length > 1 ? 'multiple' : 'single',
        categories:
          existingZone.categories.length > 0
            ? existingZone.categories.map((c) => ({
                id: c.id,
                name: c.name,
                ticketType: c.ticketType,
                description: c.description,
                price: String(c.price),
                personsPerTicket: String(c.personsPerTicket),
                totalQuantity: String(c.totalQuantity),
                isActive: c.isActive,
                seasonPassStartsAt: toDatetimeLocal(c.seasonPassStartsAt),
                seasonPassEndsAt: toDatetimeLocal(c.seasonPassEndsAt),
              }))
            : [createEmptyCategoryDraft()],
      }
    }
    if (storageKey) {
      try {
        const saved = window.sessionStorage.getItem(storageKey)
        if (saved) return { ...DEFAULT_ZONE_DRAFT, ...(JSON.parse(saved) as Partial<ZoneDraftState>) }
      } catch {
        // Ignore corrupted draft
      }
    }
    return DEFAULT_ZONE_DRAFT
  })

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

  if (!currentUser || !['ORGANIZER', 'ADMIN'].includes(currentUser.role)) {
    return (
      <OrganizerCreationLayout
        title="Unauthorized"
        backLabel="Back to Events"
        backTo="/events"
        activeStepIndex={4}
      >
        <StateBanner
          tone="error"
          title="Organizer or Admin Access Only"
          description="Only authorized Organizer and Admin accounts can configure event zones."
        />
      </OrganizerCreationLayout>
    )
  }

  if (!event || (isEditMode && !existingZone)) {
    return (
      <OrganizerCreationLayout
        title={isEditMode ? 'Zone Not Found' : 'Event Not Found'}
        backLabel="Back to Events"
        backTo="/events"
        activeStepIndex={4}
      >
        <StateBanner
          tone="error"
          title={isEditMode ? 'Zone could not be located' : 'Parent event not found'}
          description="Return to the Events directory to select a valid event or zone."
        />
      </OrganizerCreationLayout>
    )
  }

  if (!canCreateZoneForEvent(currentUser.role, event)) {
    return (
      <OrganizerCreationLayout
        title={isEditMode ? 'Edit Zone' : 'Create Zone'}
        subtitle={event.name}
        backLabel="Back to Event Zones"
        backTo={`/events/${event.id}/zones`}
        activeStepIndex={4}
      >
        <StateBanner
          tone="warning"
          title="Zone configuration locked after booking starts"
          description="Per Ticketwale rules, zone creation and structural edits are disabled once event booking has started."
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
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateDraft('imagePreviewUrl', reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async () => {
    if (submitting) return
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

    if (activeCategories.length === 0) {
      setZoneError('At least one ticket category is required.')
      return
    }

    const evtStartMs = new Date(event.bookingStartsAt).getTime()
    const evtEndMs = new Date(event.bookingEndsAt).getTime()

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
      if (!Number.isFinite(Number(cat.personsPerTicket)) || Number(cat.personsPerTicket) <= 0) {
        setZoneError(`Category ${i + 1}: Persons per ticket must be 1 or more.`)
        return
      }
      if (!Number.isFinite(Number(cat.price)) || Number(cat.price) < 0) {
        setZoneError(`Category ${i + 1}: Price must be 0 or greater.`)
        return
      }
      if (cat.ticketType === 'Season Pass' && (cat.seasonPassStartsAt || cat.seasonPassEndsAt)) {
        const spStart = new Date(cat.seasonPassStartsAt || event.bookingStartsAt).getTime()
        const spEnd = new Date(cat.seasonPassEndsAt || event.bookingEndsAt).getTime()
        if (spStart < evtStartMs || spEnd > evtEndMs || spEnd < spStart) {
          setZoneError(
            `Category ${i + 1}: Season Pass dates must stay within the parent event's booking window.`
          )
          return
        }
      }
    }

    setSubmitting(true)

    if (isEditMode && existingZone) {
      const res = await updateZone(event.id, existingZone.id, {
        name: draft.name.trim(),
        description: draft.description.trim(),
        imageUrl: draft.imagePreviewUrl || undefined,
        capacity: cap,
        categories: activeCategories.map((c, idx) => {
          const prevCat = c.id ? existingZone.categories.find((ec) => ec.id === c.id) : undefined
          return {
            id: c.id || `cat-${Date.now()}-${idx}`,
            zoneId: existingZone.id,
            name: c.name.trim(),
            ticketType: c.ticketType,
            description: c.description.trim(),
            price: Number(c.price) || 0,
            personsPerTicket: Math.max(1, Number(c.personsPerTicket) || 1),
            totalQuantity: Number(c.totalQuantity),
            soldQuantity: prevCat?.soldQuantity ?? 0,
            holdQuantity: prevCat?.holdQuantity ?? 0,
            isActive: c.isActive,
            seasonPassStartsAt: c.seasonPassStartsAt
              ? new Date(c.seasonPassStartsAt).toISOString()
              : undefined,
            seasonPassEndsAt: c.seasonPassEndsAt
              ? new Date(c.seasonPassEndsAt).toISOString()
              : undefined,
          }
        }),
      })
      setSubmitting(false)
      if (!res.ok) {
        setZoneError(res.error ?? 'Failed to update zone.')
        return
      }
      setIsDirty(false)
      navigate(`/events/${event.id}/zones/${existingZone.id}`)
      return
    }

    const res = await createZoneWithCategories({
      eventId: event.id,
      name: draft.name,
      description: draft.description,
      imageUrl: draft.imagePreviewUrl || undefined,
      capacity: cap,
      categories: activeCategories.map((c) => ({
        name: c.name.trim(),
        ticketType: c.ticketType,
        description: c.description.trim(),
        price: Number(c.price) || 0,
        personsPerTicket: Math.max(1, Number(c.personsPerTicket) || 1),
        totalQuantity: Number(c.totalQuantity),
        isActive: c.isActive,
        seasonPassStartsAt: c.seasonPassStartsAt
          ? new Date(c.seasonPassStartsAt).toISOString()
          : undefined,
        seasonPassEndsAt: c.seasonPassEndsAt
          ? new Date(c.seasonPassEndsAt).toISOString()
          : undefined,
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
    navigate(`/events/${event.id}/zones`)
  }

  return (
    <OrganizerCreationLayout
      title={isEditMode ? 'Edit Zone' : 'Create Zone'}
      subtitle={`Event: ${event.name} (${event.zonesCount} configured zone${event.zonesCount === 1 ? '' : 's'})`}
      backLabel={isEditMode ? 'Back to Zone Details' : 'Back to Event Zones'}
      backTo={
        isEditMode && existingZone
          ? `/events/${event.id}/zones/${existingZone.id}`
          : `/events/${event.id}/zones`
      }
      activeStepIndex={4}
      hasUnsavedChanges={isDirty}
      footer={
        <>
          <Button
            type="button"
            variant="secondary"
            onClick={() =>
              navigate(
                isEditMode && existingZone
                  ? `/events/${event.id}/zones/${existingZone.id}`
                  : `/events/${event.id}/zones`
              )
            }
          >
            Cancel
          </Button>
          <Button type="button" size="lg" disabled={submitting} onClick={() => void handleSubmit()}>
            {submitting
              ? isEditMode
                ? 'Updating...'
                : 'Creating...'
              : isEditMode
                ? 'Update Zone'
                : 'Create Zone'}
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
                  placeholder="e.g., Zone A - Couple Pavilion"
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
