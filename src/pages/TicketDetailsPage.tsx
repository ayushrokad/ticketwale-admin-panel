import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  Home,
  QrCode,
  Receipt,
  ShieldCheck,
  Ticket,
  User,
} from 'lucide-react'
import { KpiCard } from '@/components/shared/KpiCard'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute } from '@/lib/permissions'

/**
 * Page 8 — Dedicated Ticket Details (/tickets/:ticketId).
 * Displays ticket number + copy button, QR preview, lifecycle status chips,
 * related event & order actions, masked attendee info, and entry history timeline.
 */
export function TicketDetailsPage() {
  const { ticketId } = useParams<{ ticketId: string }>()
  const navigate = useNavigate()
  const { currentUser, tickets, events, retryFetch } = useAppSession()
  const [copied, setCopied] = useState(false)
  const [showQr, setShowQr] = useState(false)

  if (!currentUser || (!canAccessModule(currentUser.role, 'tickets') && !canAccessModule(currentUser.role, 'scanner'))) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="You do not have permission to inspect individual ticket pass details."
      />
    )
  }

  const ticket = tickets.find((t) => t.id === ticketId)
  const parentEvent = ticket ? events.find((e) => e.id === ticket.eventId) : undefined
  const homeRoute = getRoleHomeRoute(currentUser.role)
  const canViewOrders = canAccessModule(currentUser.role, 'orders')

  if (!ticket) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <ServiceUnavailableState
          variant="ticket_details"
          customHeading="Ticket Not Found or Unavailable"
          customDescription="We could not locate this ticket pass in the loaded inventory."
          onBack={() => navigate(canAccessModule(currentUser.role, 'tickets') ? '/tickets' : '/scanner/history')}
          onRetry={() => void retryFetch()}
        />
      </div>
    )
  }

  const statusBadgeVariant = (() => {
    switch (ticket.ticketStatus) {
      case 'VALID':
        return 'published'
      case 'USED':
        return 'neutral'
      case 'REFUNDED':
      case 'CANCELLED':
        return 'draft'
      case 'INVALID':
      case 'NOT_FOUND':
        return 'danger'
      default:
        return ticket.entryStatus === 'CHECKED_IN' ? 'neutral' : 'published'
    }
  })()

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(ticket.id)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-tw-ink-muted">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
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
            <h1 className="font-mono text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
              {ticket.id}
            </h1>
            <Button
              variant="secondary"
              size="icon"
              onClick={handleCopy}
              aria-label="Copy ticket number"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Badge variant={statusBadgeVariant}>
              {ticket.ticketStatus ?? ticket.entryStatus.replace('_', ' ')}
            </Badge>
            <Badge variant={ticket.paymentStatus === 'PAID' ? 'published' : 'info'}>
              {ticket.paymentStatus.replace('_', ' ')}
            </Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Privacy-protected ticket record &bull; Financial &amp; internal database IDs hidden
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="secondary" onClick={() => setShowQr((s) => !s)}>
            <QrCode className="h-4 w-4" />
            {showQr ? 'Hide QR Preview' : 'View QR'}
          </Button>
          {parentEvent && canAccessModule(currentUser.role, 'events') && (
            <Button variant="secondary" onClick={() => navigate(`/events/${parentEvent.id}`)}>
              <CalendarDays className="h-4 w-4" />
              Open Event
            </Button>
          )}
          {canViewOrders && ticket.orderId && (
            <Button onClick={() => navigate(`/orders/${ticket.orderId}`)}>
              <Receipt className="h-4 w-4" />
              Open Order
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="People Allowed" value={ticket.peopleAllowed} icon={User} />
        <KpiCard label="Entries Remaining" value={ticket.entriesRemaining} icon={Ticket} />
        <KpiCard
          label="Valid Until"
          value={new Date(ticket.validUntil).toLocaleDateString('en-IN')}
          hint={new Date(ticket.validUntil).toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
          })}
          icon={CalendarDays}
        />
      </div>

      {showQr && (
        <Card>
          <CardContent className="p-6 flex flex-col items-center justify-center text-center space-y-3">
            <div className="flex h-36 w-36 items-center justify-center rounded-2xl border-2 border-dashed border-tw-charcoal bg-white">
              <QrCode className="h-24 w-24 text-tw-charcoal" />
            </div>
            <p className="font-mono text-xs font-semibold text-tw-ink">
              {ticket.qrPayload || ticket.id}
            </p>
            <p className="text-[11px] text-tw-ink-muted max-w-sm">
              Digital admission pass preview. Verification at venue gates requires a live check-in
              server response.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-tw-border">
            <CardTitle>Event &amp; Attendee Summary</CardTitle>
            <CardDescription>Assigned zone tier and masked passholder contact info</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 text-xs">
            {(parentEvent?.galleryImageUrl || parentEvent?.mainImageUrl) && (
              <img
                src={parentEvent.galleryImageUrl || parentEvent.mainImageUrl}
                alt={ticket.eventName}
                className="h-32 w-full rounded-xl object-cover border border-tw-border"
              />
            )}
            <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-2.5">
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Event</span>
                <span className="font-semibold text-tw-ink">{ticket.eventName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Zone / Category</span>
                <span className="font-semibold text-tw-ink">
                  {ticket.zoneName} &bull; {ticket.categoryName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Attendee Name</span>
                <span className="font-semibold text-tw-ink">{ticket.attendeeName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Phone (Masked)</span>
                <span className="font-mono text-tw-ink">{ticket.attendeePhone}</span>
              </div>
              {ticket.orderNumber && (
                <div className="flex justify-between">
                  <span className="text-tw-ink-muted">Order Reference</span>
                  <span className="font-mono font-semibold text-tw-ink">{ticket.orderNumber}</span>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-tw-border">
            <CardTitle>Entry History Timeline</CardTitle>
            <CardDescription>Verified venue gate scans recorded against this ticket</CardDescription>
          </CardHeader>
          <CardContent className="p-5">
            {!ticket.entryHistory || ticket.entryHistory.length === 0 ? (
              <div className="py-8 text-center space-y-2">
                <ShieldCheck className="mx-auto h-7 w-7 text-tw-ink-muted" />
                <p className="text-xs font-semibold text-tw-ink">No gate entries recorded yet</p>
                <p className="text-[11px] text-tw-ink-muted">
                  Entry events appear here once confirmed by venue scanning operations.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {ticket.entryHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl border border-tw-border bg-tw-canvas px-4 py-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-tw-ink">
                        Admitted {item.admittedCount} attendee(s) &bull; {item.gate}
                      </p>
                      <p className="text-tw-ink-muted">Operator: {item.operatorName}</p>
                    </div>
                    <span className="font-mono text-[11px] text-tw-ink-muted">
                      {new Date(item.timestamp).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
