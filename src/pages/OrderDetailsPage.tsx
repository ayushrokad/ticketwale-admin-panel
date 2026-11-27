import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Copy,
  CreditCard,
  Home,
  Receipt,
  Ticket,
} from 'lucide-react'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, getRoleHomeRoute } from '@/lib/permissions'
import { formatCurrencyINR } from '@/lib/utils'

/**
 * Page 14 — Dedicated Order Details (/orders/:orderId).
 * Displays itemized subtotal/fees/taxes/discounts/total paid, masked customer/attendee details,
 * purchased passes, order timeline, and strictly guards refund controls on explicit backend support.
 */
export function OrderDetailsPage() {
  const { orderId } = useParams<{ orderId: string }>()
  const navigate = useNavigate()
  const { currentUser, orders, events, tickets, retryFetch } = useAppSession()
  const [copied, setCopied] = useState(false)

  if (!currentUser || !canAccessModule(currentUser.role, 'orders')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Order details are accessible only to Organizer and Admin accounts."
      />
    )
  }

  const homeRoute = getRoleHomeRoute(currentUser.role)
  const order = orders.find((o) => o.id === orderId || o.orderNumber === orderId)

  if (!order) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" size="sm" onClick={() => navigate('/orders')}>
          <ArrowLeft className="h-4 w-4" />
          Back to Orders
        </Button>
        <ServiceUnavailableState
          variant="booking_details"
          customHeading="Order Details Unavailable"
          customDescription="We could not locate this order reference or live order retrieval is unavailable."
          onBack={() => navigate('/orders')}
          onRetry={() => void retryFetch()}
        />
      </div>
    )
  }

  const relatedEvent = events.find((e) => e.id === order.eventId)
  const relatedTickets = tickets.filter(
    (t) => t.orderId === order.id || order.ticketIds?.includes(t.id)
  )

  const handleCopyRef = async () => {
    try {
      await navigator.clipboard.writeText(order.orderNumber)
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
              onClick={() => navigate('/orders')}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Orders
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
              Order {order.orderNumber}
            </h1>
            <Button
              variant="secondary"
              size="icon"
              onClick={handleCopyRef}
              aria-label="Copy order reference"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
            </Button>
            <Badge
              variant={
                order.paymentStatus === 'PAID'
                  ? 'published'
                  : order.paymentStatus === 'REFUNDED'
                    ? 'draft'
                    : 'danger'
              }
            >
              {order.paymentStatus}
            </Badge>
            <Badge variant="neutral">{order.orderStatus}</Badge>
          </div>
          <p className="text-sm text-tw-ink-muted">
            Created {new Date(order.createdAt).toLocaleString('en-IN')} &bull; Customer credentials
            protected
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {relatedEvent && (
            <Button variant="secondary" onClick={() => navigate(`/events/${relatedEvent.id}`)}>
              <CalendarDays className="h-4 w-4" />
              Open Event
            </Button>
          )}
          {relatedTickets[0] && (
            <Button onClick={() => navigate(`/tickets/${relatedTickets[0].id}`)}>
              <Ticket className="h-4 w-4" />
              Open Ticket
            </Button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-tw-border">
            <CardTitle className="flex items-center gap-2">
              <Receipt className="h-4.5 w-4.5" />
              Buyer &amp; Event Breakdown
            </CardTitle>
            <CardDescription>Masked buyer contact and purchased zone tier summary</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-4 text-xs">
            <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-2.5">
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Event</span>
                <span className="font-semibold text-tw-ink">{order.eventName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Buyer Name</span>
                <span className="font-semibold text-tw-ink">{order.customerName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Buyer Email (Masked)</span>
                <span className="font-mono text-tw-ink">{order.customerEmailMasked}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Attendee Name</span>
                <span className="font-semibold text-tw-ink">
                  {order.attendeeName || order.customerName}
                </span>
              </div>
              {order.attendeePhoneMasked && (
                <div className="flex justify-between">
                  <span className="text-tw-ink-muted">Attendee Phone (Masked)</span>
                  <span className="font-mono text-tw-ink">{order.attendeePhoneMasked}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Zone &amp; Category</span>
                <span className="font-semibold text-tw-ink">
                  {order.zoneName} &bull; {order.categoryName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Tickets Purchased</span>
                <span className="tw-tabular font-semibold text-tw-ink">{order.ticketCount}</span>
              </div>
            </div>

            {relatedTickets.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-tw-ink-muted uppercase tracking-wide">
                  Linked Ticket Passes
                </p>
                <div className="flex flex-wrap gap-2">
                  {relatedTickets.map((t) => (
                    <Button
                      key={t.id}
                      variant="secondary"
                      size="sm"
                      onClick={() => navigate(`/tickets/${t.id}`)}
                    >
                      <Ticket className="h-3.5 w-3.5" />
                      {t.id}
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader className="border-b border-tw-border">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="h-4.5 w-4.5" />
              Payment &amp; Pricing Summary
            </CardTitle>
            <CardDescription>Subtotal, platform fees, taxes, discounts, and timeline</CardDescription>
          </CardHeader>
          <CardContent className="p-5 space-y-5 text-xs">
            <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-2 tw-tabular">
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Subtotal</span>
                <span className="font-semibold text-tw-ink">
                  {formatCurrencyINR(order.subtotal ?? order.totalAmount)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Platform Fees</span>
                <span className="font-semibold text-tw-ink">
                  {formatCurrencyINR(order.fees ?? 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Taxes</span>
                <span className="font-semibold text-tw-ink">
                  {formatCurrencyINR(order.taxes ?? 0)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-tw-ink-muted">Discounts</span>
                <span className="font-semibold text-emerald-700">
                  -{formatCurrencyINR(order.discounts ?? 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-tw-border pt-2.5 text-sm font-bold text-tw-ink">
                <span>Total Paid</span>
                <span>{formatCurrencyINR(order.totalAmount)}</span>
              </div>
            </div>

            {order.paymentStatus === 'REFUNDED' && (
              <StateBanner
                tone="info"
                title="Refund Issued"
                description="This transaction was cancelled and refunded via payment settlement."
              />
            )}

            {order.timeline && order.timeline.length > 0 && (
              <div className="space-y-2">
                <p className="font-semibold text-tw-ink-muted uppercase tracking-wide">
                  Order Activity Timeline
                </p>
                <div className="space-y-2">
                  {order.timeline.map((step, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded-xl border border-tw-border bg-white px-3.5 py-2.5"
                    >
                      <span className="font-semibold text-tw-ink">{step.label}</span>
                      <span className="font-mono text-[11px] text-tw-ink-muted">
                        {new Date(step.timestamp).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
