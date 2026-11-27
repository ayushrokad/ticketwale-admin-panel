import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Layers,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useAppSession } from '@/context/AppSessionContext'
import {
  canCreateZoneForEvent,
  canDeleteEvent,
  canEditEvent,
  canPublishEvent,
  hasBookingStarted,
} from '@/lib/permissions'
import { formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'

export function EventDetailsPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const {
    currentUser,
    events,
    zones,
    teamMembers,
    togglePublishEvent,
    deleteEvent,
    assignGateStaffToEvent,
    removeGateStaffFromEvent,
  } = useAppSession()

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [selectedStaffId, setSelectedStaffId] = useState('')

  const event = eventId ? events.find((e) => e.id === eventId) : undefined
  const eventZones = event ? zones.filter((z) => z.eventId === event.id) : []
  const gateStaffList = teamMembers.filter((m) => m.role === 'GATE_STAFF')

  if (!currentUser) return null

  if (!event) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate('/events')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Button>
        <StateBanner
          tone="error"
          title="Event not found"
          description="This event may have been deleted or does not exist in your organization."
        />
      </div>
    )
  }

  const bookingStarted = hasBookingStarted(event)
  const editable = canEditEvent(currentUser.role, event)
  const canAddZone = canCreateZoneForEvent(currentUser.role, event)
  const publishable = canPublishEvent(currentUser.role, event)
  const deletable = canDeleteEvent(currentUser.role, event)

  const handleTogglePublish = async () => {
    const res = await togglePublishEvent(event.id)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Could not update publishing status.' })
      return
    }
    setFeedback({
      tone: 'success',
      text:
        event.status === 'PUBLISHED'
          ? `"${event.name}" moved back to Draft.`
          : `"${event.name}" is now Published.`,
    })
  }

  const handleDelete = async () => {
    const res = await deleteEvent(event.id)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Unable to delete event.' })
      setConfirmDeleteOpen(false)
      return
    }
    navigate('/events')
  }

  return (
    <div className="w-full space-y-6">
      {(event.galleryImageUrl || event.mainImageUrl) && (
        <section className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,2fr)_minmax(180px,1fr)]">
          {event.galleryImageUrl ? (
            <img
              src={event.galleryImageUrl}
              alt={`${event.name} gallery`}
              className="h-52 w-full rounded-2xl border border-tw-border object-cover md:h-64"
            />
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-2xl border border-tw-border bg-tw-canvas text-sm text-tw-ink-muted">
              No gallery image uploaded
            </div>
          )}
          {event.mainImageUrl ? (
            <img
              src={event.mainImageUrl}
              alt={`${event.name} main artwork`}
              className="h-52 w-full rounded-2xl border border-tw-border object-cover md:h-64"
            />
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-2xl border border-tw-border bg-tw-canvas text-sm text-tw-ink-muted">
              No main image uploaded
            </div>
          )}
        </section>
      )}

      {/* Top Action Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => navigate('/events')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-tw-ink-muted hover:text-tw-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Events
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              {event.name}
            </h1>
            <Badge variant={event.status === 'PUBLISHED' ? 'published' : 'draft'}>
              {event.status}
            </Badge>
            <Badge variant="neutral">{event.category}</Badge>
            {bookingStarted && (
              <Badge variant="info">
                <Lock className="h-3 w-3" />
                Booking Active
              </Badge>
            )}
          </div>
          <p className="text-sm text-tw-ink-muted max-w-3xl">
            {event.description || 'No description provided.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {editable && (
            <Button
              variant="secondary"
              onClick={() => navigate(`/events/${event.id}/edit`)}
            >
              <Pencil className="h-4 w-4" />
              Edit Event
            </Button>
          )}

          <Button
            variant={event.status === 'PUBLISHED' ? 'secondary' : 'default'}
            disabled={event.status === 'DRAFT' && !publishable}
            title={
              event.status === 'DRAFT' && !publishable
                ? 'Add at least 1 zone to enable publishing'
                : undefined
            }
            onClick={handleTogglePublish}
          >
            {event.status === 'PUBLISHED' ? 'Unpublish' : 'Publish Event'}
          </Button>

          {currentUser.role === 'ORGANIZER' && (
            <Button
              variant="destructive"
              disabled={!deletable}
              title={
                deletable
                  ? 'Delete draft event with zero zones'
                  : 'Remove all zones before deleting this event'
              }
              onClick={() => setConfirmDeleteOpen(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )}
        </div>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      {event.galleryImageUrl && (
        <Card className="overflow-hidden">
          <img
            src={event.galleryImageUrl}
            alt={event.name}
            className="h-52 w-full object-cover"
          />
        </Card>
      )}

      {bookingStarted && (
        <StateBanner
          tone="warning"
          title="Booking window is active"
          description="Per Ticketwale rules, event editing is hidden and creating additional zones is disabled once booking starts."
        />
      )}

      {/* Event Summary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Event Sales" value={formatCurrencyINR(event.revenue)} icon={CalendarDays} />
        <KpiCard label="Tickets Sold" value={formatNumber(event.ticketsSold)} icon={Layers} />
        <KpiCard label="Total Capacity" value={formatNumber(event.totalCapacity)} icon={Layers} />
        <KpiCard label="Configured Zones" value={formatNumber(event.zonesCount)} icon={MapPin} />
      </div>

      {/* Venue & Schedule Overview */}
      <Card>
        <CardContent className="p-5 grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
          <div>
            <p className="font-semibold uppercase tracking-wide text-tw-ink-muted">
              Event Schedule
            </p>
            <p className="mt-1 font-semibold text-tw-ink">
              {formatDateRange(event.eventStartsAt, event.eventEndsAt)}
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-wide text-tw-ink-muted">
              Booking Window
            </p>
            <p className="mt-1 font-semibold text-tw-ink">
              {formatDateRange(event.bookingStartsAt, event.bookingEndsAt)}
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase tracking-wide text-tw-ink-muted">
              Venue &amp; Refund Policy
            </p>
            <p className="mt-1 font-semibold text-tw-ink">
              {event.venueName}, {event.city}, {event.state} &bull; {event.refundPolicy}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Event Zones Overview (Full-Page Link to Create Zone) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-tw-border">
          <div>
            <CardTitle>Event Zones ({eventZones.length})</CardTitle>
            <CardDescription>
              Configure zones and ticket categories. At least one zone is required before
              publishing.
            </CardDescription>
          </div>
          <Button
            disabled={!canAddZone}
            onClick={() => navigate(`/events/${event.id}/zones/create`)}
          >
            <Plus className="h-4 w-4" />
            Create Zone
          </Button>
        </CardHeader>
        <CardContent className="p-5">
          {eventZones.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm font-semibold text-tw-ink">No zones configured yet</p>
              <p className="text-xs text-tw-ink-muted max-w-md mx-auto">
                Add at least one zone with ticket categories before you can publish this event.
              </p>
              {canAddZone && (
                <Button
                  size="sm"
                  onClick={() => navigate(`/events/${event.id}/zones/create`)}
                >
                  <Plus className="h-4 w-4" />
                  Create First Zone
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {eventZones.map((zone) => (
                <div
                  key={zone.id}
                  className="rounded-2xl border border-tw-border bg-tw-canvas p-4 space-y-3"
                >
                  {zone.imageUrl ? (
                    <img src={zone.imageUrl} alt={zone.name} className="h-36 w-full rounded-xl object-cover" />
                  ) : null}
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-tw-ink">{zone.name}</h3>
                      <p className="text-xs text-tw-ink-muted">
                        {zone.description || 'No description'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 tw-tabular text-xs">
                      <Badge variant="neutral">Cap {zone.capacity}</Badge>
                      <Badge variant="published">Sold {zone.sold}</Badge>
                      <Badge variant={zone.available < 0 ? 'danger' : 'info'}>
                        Avail {zone.available}
                      </Badge>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="h-7 px-2.5 text-[11px]"
                        onClick={() => navigate(`/events/${event.id}/zones/${zone.id}`)}
                      >
                        Manage Zone
                      </Button>
                    </div>
                  </div>

                  <p className="text-[11px] text-tw-ink-muted">
                    Booking inherits event dates:{' '}
                    <span className="font-semibold text-tw-ink">
                      {formatDateRange(zone.bookingStartsAt, zone.bookingEndsAt)}
                    </span>
                  </p>

                  <div className="space-y-2">
                    {zone.categories.map((cat) => (
                      <div
                        key={cat.id}
                        className="flex items-center justify-between rounded-xl border border-tw-border bg-white px-3 py-2 text-xs"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-tw-ink">{cat.name}</span>
                            <Badge variant={cat.isActive ? 'published' : 'neutral'}>
                              {cat.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                          <p className="text-[11px] text-tw-ink-muted">
                            {cat.ticketType} &bull; {cat.personsPerTicket} person(s) per ticket
                          </p>
                        </div>
                        <div className="text-right tw-tabular">
                          <p className="font-bold text-tw-ink">{formatCurrencyINR(cat.price)}</p>
                          <p className="text-[11px] text-tw-ink-muted">
                            {cat.soldQuantity}/{cat.totalQuantity}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Assigned Gate Staff */}
      <Card>
        <CardHeader className="border-b border-tw-border">
          <CardTitle className="text-sm">
            Assigned Gate Staff ({event.assignedGateStaffIds.length})
          </CardTitle>
          <CardDescription>
            Bidirectional assignment synced with Team Member details.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-5 space-y-3">
          {event.assignedGateStaffIds.length === 0 ? (
            <p className="text-xs text-tw-ink-muted">No Gate Staff assigned to this event yet.</p>
          ) : (
            <div className="space-y-2">
              {event.assignedGateStaffIds.map((staffId) => {
                const staff = teamMembers.find((m) => m.id === staffId)
                return (
                  <div
                    key={staffId}
                    className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-3.5 py-2 text-xs"
                  >
                    <span className="font-semibold text-tw-ink">
                      {staff ? `${staff.name} (${staff.email})` : staffId}
                    </span>
                    <button
                      type="button"
                      onClick={async () => {
                        const res = await removeGateStaffFromEvent(staffId, event.id)
                        if (!res.ok) {
                          setFeedback({ tone: 'error', text: res.error ?? 'Removal failed.' })
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold text-red-700 hover:bg-red-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              value={selectedStaffId}
              onChange={(e) => setSelectedStaffId(e.target.value)}
              className="h-9 flex-1 rounded-xl border border-tw-border bg-white px-3 text-xs text-tw-ink"
              aria-label="Select Gate Staff to assign"
            >
              <option value="">Select Gate Staff to assign...</option>
              {gateStaffList
                .filter((s) => !event.assignedGateStaffIds.includes(s.id))
                .map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.email})
                  </option>
                ))}
            </select>
            <Button
              size="sm"
              disabled={!selectedStaffId}
              onClick={async () => {
                if (!selectedStaffId) return
                const res = await assignGateStaffToEvent(selectedStaffId, event.id)
                if (!res.ok) {
                  setFeedback({ tone: 'error', text: res.error ?? 'Assignment failed.' })
                }
                setSelectedStaffId('')
              }}
            >
              <UserPlus className="h-3.5 w-3.5" />
              Assign Gate Staff
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Delete Confirmation */}
      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
            <DialogDescription>
              Permanently remove &ldquo;{event.name}&rdquo;?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>Only Organizer accounts can delete events with zero zones.</span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmDeleteOpen(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete}>
                Confirm Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
