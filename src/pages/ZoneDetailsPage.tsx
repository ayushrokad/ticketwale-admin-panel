import React, { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  Home,
  Layers,
  Lock,
  Pencil,
  Trash2,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute, hasBookingStarted } from '@/lib/permissions'
import { formatCurrencyINR, formatDateRange, formatNumber } from '@/lib/utils'
import type { TicketCategory } from '@/types/ticketwale'

/**
 * Page 6 — Zone Details (/events/:eventId/zones/:zoneId).
 * Displays zone summary, booking-lock status explanation, ticket category metrics
 * without internal DB IDs, Edit Zone link, and password-confirmed Delete Zone dialog.
 */
export function ZoneDetailsPage() {
  const { eventId, zoneId } = useParams<{ eventId: string; zoneId: string }>()
  const navigate = useNavigate()
  const { currentUser, events, zones, deleteZone, updateCategoryInZone } = useAppSession()

  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )
  const [deleteZoneOpen, setDeleteZoneOpen] = useState(false)
  const [managerPassword, setManagerPassword] = useState('')
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const event = events.find((e) => e.id === eventId)
  const zone = zones.find((z) => z.id === zoneId && z.eventId === eventId)

  if (!currentUser || !canAccessModule(currentUser.role, 'zones')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Zone and ticket category management is restricted to Organizer and Admin accounts."
      />
    )
  }

  const homeRoute = getRoleHomeRoute(currentUser.role)

  if (!event || !zone) {
    return (
      <div className="space-y-4">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => navigate(eventId ? `/events/${eventId}/zones` : '/events')}
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Event Zones
        </Button>
        <StateBanner
          tone="error"
          title="Zone not found"
          description="The requested zone could not be located under this event."
        />
      </div>
    )
  }

  const bookingStarted = hasBookingStarted(event)
  const totalAllocatedCats = zone.categories.reduce((s, c) => s + c.totalQuantity, 0)
  const hasNegativeAvailability = zone.available < 0
  const hasActiveCategory = zone.categories.some((c) => c.isActive)

  const handleDeleteZone = async (e: React.FormEvent) => {
    e.preventDefault()
    setDeleteError(null)
    setSubmitting(true)
    const res = await deleteZone(event.id, zone.id, managerPassword)
    setSubmitting(false)
    if (!res.ok) {
      setDeleteError(res.error ?? 'Could not delete zone.')
      return
    }
    navigate(`/events/${event.id}/zones`)
  }

  const handleToggleCategoryActive = async (cat: TicketCategory) => {
    const res = await updateCategoryInZone(event.id, zone.id, cat.id, {
      isActive: !cat.isActive,
    })
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to toggle category status.' })
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-tw-ink-muted">
            <button
              type="button"
              onClick={() => navigate(`/events/${event.id}/zones`)}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Event Zones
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
              {zone.name}
            </h1>
            <Badge variant={hasActiveCategory ? 'published' : 'neutral'}>
              {hasActiveCategory ? 'Active Zone' : 'Inactive'}
            </Badge>
            {bookingStarted && (
              <Badge variant="info">
                <Lock className="h-3 w-3" />
                Booking Active
              </Badge>
            )}
            {hasNegativeAvailability && (
              <Badge variant="danger">Anomalous Negative Availability</Badge>
            )}
          </div>
          <p className="text-sm text-tw-ink-muted">{zone.description || 'No description.'}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            disabled={bookingStarted}
            title={bookingStarted ? 'Zone editing locked after booking starts' : undefined}
            onClick={() => navigate(`/events/${event.id}/zones/${zone.id}/edit`)}
          >
            <Pencil className="h-4 w-4" />
            Edit Zone
          </Button>
          <Button
            variant="destructive"
            disabled={zone.sold > 0}
            title={zone.sold > 0 ? 'Cannot delete a zone with sold tickets' : 'Delete zone'}
            onClick={() => {
              setManagerPassword('')
              setDeleteError(null)
              setDeleteZoneOpen(true)
            }}
          >
            <Trash2 className="h-4 w-4" />
            Delete Zone
          </Button>
        </div>
      </div>

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      {bookingStarted && (
        <StateBanner
          tone="warning"
          title="Zone Configuration Read-Only"
          description="Ticket booking is currently open for this event. Structural edits are locked to protect active attendee reservations."
        />
      )}

      {zone.imageUrl && (
        <Card className="overflow-hidden">
          <img src={zone.imageUrl} alt={zone.name} className="h-52 w-full object-cover" />
        </Card>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Capacity" value={formatNumber(zone.capacity)} icon={Layers} />
        <KpiCard
          label="Available"
          value={formatNumber(zone.available)}
          hint={hasNegativeAvailability ? 'Check over-allocation' : undefined}
          icon={Layers}
        />
        <KpiCard label="Sold" value={formatNumber(zone.sold)} icon={Layers} />
        <KpiCard label="Held" value={formatNumber(zone.hold)} icon={Layers} />
      </div>

      <div className="flex items-start gap-2.5 rounded-xl border border-tw-border bg-white px-4 py-3 text-xs text-tw-ink-muted">
        <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#4D7C0F]" />
        <span>
          Zone booking period inherits the parent event window:{' '}
          <strong className="text-tw-ink">
            {formatDateRange(zone.bookingStartsAt, zone.bookingEndsAt)}
          </strong>
        </span>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-tw-border">
          <div>
            <CardTitle>Ticket Categories ({zone.categories.length})</CardTitle>
            <CardDescription>
              Allocated inventory: {formatNumber(totalAllocatedCats)} / {formatNumber(zone.capacity)}{' '}
              zone capacity
            </CardDescription>
          </div>
          {!bookingStarted && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/events/${event.id}/zones/${zone.id}/edit`)}
            >
              <Pencil className="h-3.5 w-3.5" />
              Manage Categories
            </Button>
          )}
        </CardHeader>
        <CardContent className="p-5 space-y-4">
          {zone.categories.map((cat) => {
            const catAvailable = cat.totalQuantity - cat.soldQuantity - cat.holdQuantity
            return (
              <div
                key={cat.name}
                className="rounded-2xl border border-tw-border bg-tw-canvas p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-tw-ink">{cat.name}</span>
                      <Badge variant="lime">{cat.ticketType}</Badge>
                      <Badge variant={cat.isActive ? 'published' : 'neutral'}>
                        {cat.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                    <p className="text-xs text-tw-ink-muted">
                      {cat.description || 'No description'} &bull; {cat.personsPerTicket} person(s)
                      per ticket
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="tw-tabular text-base font-bold text-tw-ink">
                      {formatCurrencyINR(cat.price)}
                    </span>
                    <Switch
                      checked={cat.isActive}
                      onCheckedChange={() => void handleToggleCategoryActive(cat)}
                      aria-label={`Toggle ${cat.name} status`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs tw-tabular sm:grid-cols-4 border-t border-tw-border pt-3">
                  <div>
                    <span className="text-tw-ink-muted">Total Qty:</span>{' '}
                    <strong>{formatNumber(cat.totalQuantity)}</strong>
                  </div>
                  <div>
                    <span className="text-tw-ink-muted">Sold:</span>{' '}
                    <strong>{formatNumber(cat.soldQuantity)}</strong>
                  </div>
                  <div>
                    <span className="text-tw-ink-muted">Available:</span>{' '}
                    <strong className={catAvailable < 0 ? 'text-red-700' : undefined}>
                      {formatNumber(catAvailable)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-tw-ink-muted">Held:</span>{' '}
                    <strong>{formatNumber(cat.holdQuantity)}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-tw-ink-muted">
                  <span>
                    Booking period: {formatDateRange(zone.bookingStartsAt, zone.bookingEndsAt)}
                  </span>
                  {cat.ticketType === 'Season Pass' &&
                    cat.seasonPassStartsAt &&
                    cat.seasonPassEndsAt && (
                      <span className="font-semibold text-tw-ink">
                        Season Pass Window:{' '}
                        {formatDateRange(cat.seasonPassStartsAt, cat.seasonPassEndsAt)}
                      </span>
                    )}
                </div>
              </div>
            )
          })}
        </CardContent>
      </Card>

      {/* Password-Confirmed Delete Zone Modal */}
      <Dialog open={deleteZoneOpen} onOpenChange={setDeleteZoneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Zone</DialogTitle>
            <DialogDescription>
              Permanently remove &ldquo;{zone.name}&rdquo; from {event.name}?
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleDeleteZone} className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Deleting the last remaining zone returns a published event to Draft status. Events
                with zero zones can then be deleted by an Organizer.
              </span>
            </div>

            {deleteError && <StateBanner tone="error" title={deleteError} />}

            <div>
              <Label htmlFor="delete-zone-password">Confirm manager password *</Label>
              <Input
                id="delete-zone-password"
                type="password"
                placeholder="Enter your password to authorize deletion"
                value={managerPassword}
                onChange={(e) => setManagerPassword(e.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                onClick={() => setDeleteZoneOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" variant="destructive" disabled={submitting}>
                {submitting ? 'Deleting...' : 'Confirm Delete Zone'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
