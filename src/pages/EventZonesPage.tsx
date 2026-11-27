import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Home,
  Layers,
  Lock,
  Plus,
  Search,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import {
  canAccessModule,
  canCreateZoneForEvent,
  getRoleHomeRoute,
  hasBookingStarted,
} from '@/lib/permissions'
import { formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'

const PAGE_SIZE = 6

/**
 * Page 5 — Dedicated Event Zone List (/events/:eventId/zones).
 * Displays searchable, paginated zones for a parent event, hides Add Zone after booking starts,
 * and drills cleanly into Zone Details (/events/:eventId/zones/:zoneId).
 */
export function EventZonesPage() {
  const { eventId } = useParams<{ eventId: string }>()
  const navigate = useNavigate()
  const { currentUser, events, zones, dashboardStatus, dashboardError, retryFetch } = useAppSession()

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const event = events.find((e) => e.id === eventId)
  const eventZones = useMemo(
    () => zones.filter((z) => z.eventId === eventId),
    [zones, eventId]
  )

  const filteredZones = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return eventZones
    return eventZones.filter(
      (z) =>
        z.name.toLowerCase().includes(q) ||
        z.description.toLowerCase().includes(q)
    )
  }, [eventZones, search])

  if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Event zone management is accessible only to Organizer and Admin accounts."
      />
    )
  }

  const homeRoute = getRoleHomeRoute(currentUser.role)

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
          description="Select an existing event from your Events directory to view its zones."
        />
      </div>
    )
  }

  const bookingStarted = hasBookingStarted(event)
  const canAddZone = canCreateZoneForEvent(currentUser.role, event)
  const totalPages = Math.max(1, Math.ceil(filteredZones.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedZones = filteredZones.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-tw-ink-muted">
            <button
              type="button"
              onClick={() => navigate(`/events/${event.id}`)}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Event
            </button>
            <span>/</span>
            <button
              type="button"
              onClick={() => navigate(homeRoute)}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              Event Zones
            </h1>
            <Badge variant={event.status === 'PUBLISHED' ? 'published' : 'draft'}>
              {event.status}
            </Badge>
            {bookingStarted && (
              <Badge variant="info">
                <Lock className="h-3 w-3" />
                Read-Only (Booking Active)
              </Badge>
            )}
          </div>
          <p className="text-sm text-tw-ink-muted">{event.name}</p>
        </div>

        {canAddZone && (
          <Button
            size="lg"
            onClick={() => navigate(`/events/${event.id}/zones/create`)}
          >
            <Plus className="h-4 w-4" />
            Add Zone
          </Button>
        )}
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-tw-border bg-white px-4 py-3 text-xs text-tw-ink-muted">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#4D7C0F]" />
        <span>
          Event booking period:{' '}
          <strong className="text-tw-ink">
            {formatDateRange(event.bookingStartsAt, event.bookingEndsAt)}
          </strong>
          {bookingStarted
            ? ' — Zone additions are locked now that public bookings have started.'
            : ' — New zones inherit this schedule automatically.'}
        </span>
      </div>

      {dashboardStatus === 'error' && (
        <StateBanner
          tone="error"
          title="Unable to load event zones"
          description={dashboardError ?? 'Check connectivity and retry.'}
          action={
            <Button size="sm" variant="secondary" onClick={() => void retryFetch()}>
              Retry
            </Button>
          }
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
          <Input
            placeholder="Search zones by name or description..."
            className="pl-10"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </div>
        <span className="text-xs font-semibold text-tw-ink-muted tw-tabular">
          Showing {filteredZones.length} zone{filteredZones.length === 1 ? '' : 's'}
        </span>
      </div>

      {filteredZones.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
              <Layers className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-semibold text-tw-ink">
                {search ? 'No matching zones' : 'No zones configured yet'}
              </p>
              <p className="text-xs text-tw-ink-muted max-w-md mx-auto">
                {search
                  ? 'Clear your search query to view all configured zones for this event.'
                  : 'Create at least one zone with ticket categories before publishing this event.'}
              </p>
            </div>
            {canAddZone && !search && (
              <Button size="sm" onClick={() => navigate(`/events/${event.id}/zones/create`)}>
                <Plus className="h-4 w-4" />
                Add First Zone
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {paginatedZones.map((zone) => {
            const prices = zone.categories.map((c) => c.price)
            const startingPrice = prices.length > 0 ? Math.min(...prices) : 0
            const hasActiveCat = zone.categories.some((c) => c.isActive)

            return (
              <Card key={zone.id} className="overflow-hidden flex flex-col justify-between">
                {zone.imageUrl && (
                  <img
                    src={zone.imageUrl}
                    alt={zone.name}
                    className="h-32 w-full object-cover border-b border-tw-border"
                  />
                )}
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-tw-ink">{zone.name}</h2>
                      <p className="mt-0.5 text-xs text-tw-ink-muted line-clamp-2">
                        {zone.description || 'No description provided.'}
                      </p>
                    </div>
                    <Badge variant={hasActiveCat ? 'published' : 'neutral'}>
                      {hasActiveCat ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-tw-border bg-tw-canvas p-3 text-xs tw-tabular">
                    <div>
                      <span className="text-tw-ink-muted block">Starting price</span>
                      <strong className="text-tw-ink">{formatCurrencyINR(startingPrice)}</strong>
                    </div>
                    <div>
                      <span className="text-tw-ink-muted block">Capacity</span>
                      <strong className="text-tw-ink">{formatNumber(zone.capacity)}</strong>
                    </div>
                    <div>
                      <span className="text-tw-ink-muted block">Sold / Held</span>
                      <strong className="text-tw-ink">
                        {formatNumber(zone.sold)} / {formatNumber(zone.hold)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-tw-ink-muted block">Available</span>
                      <strong className={zone.available < 0 ? 'text-red-700' : 'text-tw-ink'}>
                        {formatNumber(zone.available)}
                      </strong>
                    </div>
                  </div>
                </CardContent>

                <div className="border-t border-tw-border bg-tw-canvas/60 px-5 py-3 flex items-center justify-between">
                  <span className="text-[11px] font-medium text-tw-ink-muted">
                    {zone.categories.length} category tier{zone.categories.length === 1 ? '' : 's'}
                  </span>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => navigate(`/events/${event.id}/zones/${zone.id}`)}
                  >
                    View Details
                  </Button>
                </div>
              </Card>
            )
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2 text-xs text-tw-ink-muted">
          <span>
            Page {safePage} of {totalPages}
          </span>
          <div className="flex gap-1.5">
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Prev
            </Button>
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
