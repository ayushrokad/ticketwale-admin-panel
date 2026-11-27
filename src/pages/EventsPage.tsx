import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  CalendarDays,
  Lock,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import { useAppSession } from '@/context/AppSessionContext'
import {
  canAccessModule,
  canDeleteEvent,
  canEditEvent,
  canPublishEvent,
  hasBookingStarted,
} from '@/lib/permissions'
import { formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'
import type { EventRecord } from '@/types/ticketwale'

export function EventsPage() {
  const { currentUser, events, togglePublishEvent, deleteEvent } = useAppSession()
  const navigate = useNavigate()

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PUBLISHED' | 'DRAFT'>('ALL')
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )
  const [confirmDeleteEvent, setConfirmDeleteEvent] = useState<EventRecord | null>(null)

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return events.filter((e) => {
      if (statusFilter !== 'ALL' && e.status !== statusFilter) return false
      if (!q) return true
      return (
        e.name.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q) ||
        e.city.toLowerCase().includes(q) ||
        e.venueName.toLowerCase().includes(q)
      )
    })
  }, [events, statusFilter, searchQuery])

  if (!currentUser || !canAccessModule(currentUser.role, 'events')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Events management is accessible only to Organizer and Admin accounts."
      />
    )
  }

  const isOrganizer = currentUser.role === 'ORGANIZER'

  const handleTogglePublish = async (evt: EventRecord) => {
    const res = await togglePublishEvent(evt.id)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Could not update publishing status.' })
      return
    }
    setFeedback({
      tone: 'success',
      text:
        evt.status === 'PUBLISHED'
          ? `"${evt.name}" moved back to Draft.`
          : `"${evt.name}" is now Published.`,
    })
  }

  const handleDeleteConfirmed = async () => {
    if (!confirmDeleteEvent) return
    const res = await deleteEvent(confirmDeleteEvent.id)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Could not delete event.' })
      setConfirmDeleteEvent(null)
      return
    }
    setFeedback({
      tone: 'success',
      text: `Event "${confirmDeleteEvent.name}" deleted.`,
    })
    setConfirmDeleteEvent(null)
  }

  return (
    <div className="w-full space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Events</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            {isOrganizer
              ? 'Create events, configure zones and ticket categories, assign Gate Staff, and control publishing.'
              : 'Manage event operations, zones, and Gate Staff assignments.'}
          </p>
        </div>

        {isOrganizer ? (
          <Button onClick={() => navigate('/events/create')}>
            <Plus className="h-4 w-4" />
            Create Event
          </Button>
        ) : null}
      </div>

      {feedback ? (
        <StateBanner
          tone={feedback.tone}
          title={feedback.text}
          action={
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-xs font-semibold underline"
            >
              Dismiss
            </button>
          }
        />
      ) : null}

      {/* Search & Status Filters */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
          <Input
            placeholder="Search events, venue, or city"
            className="pl-10"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search events"
          />
        </div>

        <Tabs
          value={statusFilter}
          onValueChange={(v) => setStatusFilter(v as 'ALL' | 'PUBLISHED' | 'DRAFT')}
        >
          <TabsList>
            <TabsTrigger value="ALL">All ({events.length})</TabsTrigger>
            <TabsTrigger value="PUBLISHED">
              Published ({events.filter((e) => e.status === 'PUBLISHED').length})
            </TabsTrigger>
            <TabsTrigger value="DRAFT">
              Draft ({events.filter((e) => e.status === 'DRAFT').length})
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Events Grid */}
      {filteredEvents.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
              <CalendarDays className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-tw-ink">No matching events</p>
              <p className="text-xs text-tw-ink-muted">
                {searchQuery
                  ? 'Clear your search query or switch status filter.'
                  : isOrganizer
                    ? 'Click "Create Event" to set up your first event.'
                    : 'No events are currently available in this workspace.'}
              </p>
            </div>
            {isOrganizer && !searchQuery && (
              <Button size="sm" onClick={() => navigate('/events/create')}>
                <Plus className="h-4 w-4" />
                Create Event
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          {filteredEvents.map((evt) => {
            const bookingActive = hasBookingStarted(evt)
            const publishable = canPublishEvent(currentUser.role, evt)
            const deletable = canDeleteEvent(currentUser.role, evt)
            const editable = canEditEvent(currentUser.role, evt)

            return (
              <Card key={evt.id} className="overflow-hidden flex flex-col justify-between">
                {(evt.galleryImageUrl || evt.mainImageUrl) && (
                  <img
                    src={evt.galleryImageUrl || evt.mainImageUrl}
                    alt={evt.name}
                    className="h-36 w-full object-cover border-b border-tw-border"
                  />
                )}
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}>
                          {evt.status}
                        </Badge>
                        <Badge variant="neutral">{evt.category}</Badge>
                        {bookingActive ? (
                          <Badge variant="info">
                            <Lock className="h-3 w-3" />
                            Booking Active
                          </Badge>
                        ) : null}
                      </div>
                      <h2 className="text-lg font-bold text-tw-ink leading-snug">{evt.name}</h2>
                    </div>

                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/events/${evt.id}`)}
                    >
                      Details &amp; Zones
                    </Button>
                  </div>

                  <p className="text-xs leading-relaxed text-tw-ink-muted line-clamp-2">
                    {evt.description || 'No event description provided.'}
                  </p>

                  <div className="grid grid-cols-1 gap-2 text-xs text-tw-ink-muted sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <CalendarDays className="h-3.5 w-3.5 shrink-0 text-tw-ink" />
                      <span>{formatDateRange(evt.eventStartsAt, evt.eventEndsAt)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 shrink-0 text-tw-ink" />
                      <span className="truncate">
                        {evt.venueName}, {evt.city}, {evt.state}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge variant="neutral" className="tw-tabular">
                      {formatCurrencyINR(evt.revenue)} Sales
                    </Badge>
                    <Badge variant="neutral" className="tw-tabular">
                      {String(evt.zonesCount).padStart(2, '0')} Zones
                    </Badge>
                    <Badge variant="neutral" className="tw-tabular">
                      {formatNumber(evt.ticketsSold)} / {formatNumber(evt.totalCapacity)} Sold
                    </Badge>
                  </div>
                </CardContent>

                <div className="border-t border-tw-border bg-tw-canvas/60 px-5 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant={evt.status === 'PUBLISHED' ? 'secondary' : 'default'}
                      disabled={evt.status === 'DRAFT' && !publishable}
                      title={
                        evt.status === 'DRAFT' && !publishable
                          ? 'Publishing requires at least 1 zone'
                          : undefined
                      }
                      onClick={() => handleTogglePublish(evt)}
                    >
                      {evt.status === 'PUBLISHED' ? 'Set Draft' : 'Publish'}
                    </Button>

                    {editable ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/events/${evt.id}/edit`)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                    ) : (
                      <span className="text-[11px] font-medium text-tw-ink-muted">
                        Editing locked (booking started)
                      </span>
                    )}

                    {evt.status === 'DRAFT' && !publishable ? (
                      <span className="text-[11px] font-medium text-amber-700">
                        Needs &ge; 1 zone to publish
                      </span>
                    ) : null}
                  </div>

                  {isOrganizer ? (
                    <Button
                      size="sm"
                      variant="destructive"
                      disabled={!deletable}
                      title={
                        deletable
                          ? 'Delete draft event with zero zones'
                          : 'Cannot delete event while zones exist'
                      }
                      onClick={() => setConfirmDeleteEvent(evt)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </Button>
                  ) : null}
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {/* Delete Event Confirmation Dialog (Organizer Only, 0 Zones) */}
      <Dialog
        open={Boolean(confirmDeleteEvent)}
        onOpenChange={(open) => {
          if (!open) setConfirmDeleteEvent(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Event</DialogTitle>
            <DialogDescription>
              This permanently removes &ldquo;{confirmDeleteEvent?.name}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-900">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Only Organizer accounts can delete events with zero zones. This action cannot be
                undone.
              </span>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="secondary" onClick={() => setConfirmDeleteEvent(null)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteConfirmed}>
                Confirm Delete
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
