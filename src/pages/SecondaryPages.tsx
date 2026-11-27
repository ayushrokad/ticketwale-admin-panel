import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import {
  AlertTriangle,
  BarChart3,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  History,
  KeyRound,
  Keyboard,
  LogOut,
  Mail,
  Pencil,
  Plus,
  QrCode,
  RotateCcw,
  Search,
  Send,
  Ticket,
  TicketCheck,
  Trash2,
  Undo2,
  VideoOff,
} from 'lucide-react'
import { StateBanner } from '@/components/shared/StateBanner'
import { KpiCard } from '@/components/shared/KpiCard'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/controls'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input, Label } from '@/components/ui/input'
import { useAppSession } from '@/context/AppSessionContext'
import { canAccessModule, ROLE_LABELS } from '@/lib/permissions'
import { ticketwaleApi } from '@/services/ticketwaleApi'
import { formatCurrencyINR, formatNumber, getInitials } from '@/lib/utils'
import type {
  ApiPendingResult,
  TicketInventoryItem,
  VerifiedTicketPayload,
} from '@/types/ticketwale'

function isPendingResult(
  value: ApiPendingResult | VerifiedTicketPayload | null
): value is ApiPendingResult {
  return Boolean(value && 'status' in value && value.status === 'PENDING_BACKEND_API')
}

export function AnalyticsPage() {
  const { currentUser, events, zones, backendConfigured } = useAppSession()
  const [searchQuery, setSearchQuery] = useState('')
  const [expandedEventId, setExpandedEventId] = useState<string | null>(events[0]?.id ?? null)

  if (!currentUser || !canAccessModule(currentUser.role, 'analytics')) {
    return (
      <StateBanner
        tone="error"
        title="Organizer-Only Analytics"
        description="Analytics is hidden for Admin, Sub Admin, and Gate Staff accounts in the Ticketwale architecture."
      />
    )
  }

  const filteredEvents = events.filter((e) =>
    e.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
  )
  const totalSold = zones.reduce((acc, z) => acc + z.sold, 0)
  const negativeZonesCount = zones.filter((z) => z.available < 0).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Analytics</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Organization-wide event and zone performance (Organizer exclusive).
          </p>
        </div>
        {!backendConfigured && <Badge variant="preview">Derived Local Metrics</Badge>}
      </div>

      {negativeZonesCount > 0 && (
        <StateBanner
          tone="error"
          title="Anomalous Negative Zone Availability Detected"
          description={`${negativeZonesCount} zone(s) report negative remaining inventory. Values are preserved raw for audit rather than silently clamped to zero.`}
        />
      )}

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
        <Input
          placeholder="Search event analytics"
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard label="Total Events" value={formatNumber(events.length)} icon={BarChart3} highlight />
        <KpiCard label="Total Zones" value={formatNumber(zones.length)} icon={Ticket} />
        <KpiCard label="Zone Tickets Sold" value={formatNumber(totalSold)} icon={TicketCheck} />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">
          Event Performance ({filteredEvents.length} total)
        </p>
        {filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-tw-ink-muted">
              No analytics records available yet.
            </CardContent>
          </Card>
        ) : (
          filteredEvents.map((evt) => {
            const evtZones = zones.filter((z) => z.eventId === evt.id)
            const sold = evtZones.reduce((acc, z) => acc + z.sold, 0)
            const available = evtZones.reduce((acc, z) => acc + z.available, 0)
            const hold = evtZones.reduce((acc, z) => acc + z.hold, 0)
            const hasAnomaly = evtZones.some((z) => z.available < 0) || available < 0
            const expanded = expandedEventId === evt.id

            return (
              <Card key={evt.id} className={hasAnomaly ? 'border-red-300' : undefined}>
                <button
                  type="button"
                  onClick={() => setExpandedEventId(expanded ? null : evt.id)}
                  className="flex w-full items-center justify-between gap-4 p-5 text-left"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-tw-ink">{evt.name}</p>
                      {hasAnomaly && (
                        <Badge variant="danger">Negative Inventory Anomaly</Badge>
                      )}
                    </div>
                    <p className="text-xs text-tw-ink-muted tw-tabular">
                      {evtZones.length} Zone(s) &bull; Sold {formatNumber(sold)} &bull; Available{' '}
                      {formatNumber(available)} &bull; Hold {formatNumber(hold)}
                    </p>
                  </div>
                  {expanded ? (
                    <ChevronUp className="h-4 w-4 text-tw-ink-muted shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 text-tw-ink-muted shrink-0" />
                  )}
                </button>
                {expanded ? (
                  <CardContent className="border-t border-tw-border pt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                    {evtZones.length === 0 ? (
                      <p className="text-xs text-tw-ink-muted">No zones configured for this event.</p>
                    ) : (
                      evtZones.map((zone) => {
                        const negativeZone = zone.available < 0
                        return (
                          <div
                            key={zone.id}
                            className={`rounded-xl border p-4 space-y-3 ${
                              negativeZone
                                ? 'border-red-300 bg-red-50/40'
                                : 'border-tw-border bg-tw-canvas'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-sm font-bold text-tw-ink">{zone.name}</p>
                              {negativeZone && (
                                <Badge variant="danger">
                                  <AlertTriangle className="h-3 w-3" />
                                  Anomaly: {zone.available}
                                </Badge>
                              )}
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs tw-tabular">
                              <div>
                                <span className="text-tw-ink-muted">Capacity:</span>{' '}
                                <strong>{formatNumber(zone.capacity)}</strong>
                              </div>
                              <div>
                                <span className="text-tw-ink-muted">Sold:</span>{' '}
                                <strong>{formatNumber(zone.sold)}</strong>
                              </div>
                              <div>
                                <span className="text-tw-ink-muted">Available:</span>{' '}
                                <strong className={negativeZone ? 'text-red-700' : undefined}>
                                  {formatNumber(zone.available)}
                                </strong>
                              </div>
                              <div>
                                <span className="text-tw-ink-muted">Hold:</span>{' '}
                                <strong>{formatNumber(zone.hold)}</strong>
                              </div>
                            </div>
                            {zone.categories.length > 0 && (
                              <div className="space-y-1.5 border-t border-tw-border pt-2.5">
                                {zone.categories.map((cat) => (
                                  <div
                                    key={cat.id}
                                    className="flex items-center justify-between text-[11px] text-tw-ink-muted tw-tabular"
                                  >
                                    <span>
                                      {cat.name} ({formatCurrencyINR(cat.price)})
                                    </span>
                                    <span className="font-semibold text-tw-ink">
                                      {cat.soldQuantity}/{cat.totalQuantity} sold
                                    </span>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        )
                      })
                    )}
                  </CardContent>
                ) : null}
              </Card>
            )
          })
        )}
      </div>
    </div>
  )
}

export function TicketsPage() {
  const { currentUser, tickets, events, backendConfigured } = useAppSession()
  const [eventFilter, setEventFilter] = useState('ALL')
  const [entryFilter, setEntryFilter] = useState<'ALL' | TicketInventoryItem['entryStatus']>('ALL')
  const [search, setSearch] = useState('')
  const [selectedTicket, setSelectedTicket] = useState<TicketInventoryItem | null>(null)

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase()
    return tickets.filter((t) => {
      if (eventFilter !== 'ALL' && t.eventId !== eventFilter) return false
      if (entryFilter !== 'ALL' && t.entryStatus !== entryFilter) return false
      if (!q) return true
      return (
        t.id.toLowerCase().includes(q) ||
        t.attendeeName.toLowerCase().includes(q) ||
        t.zoneName.toLowerCase().includes(q) ||
        t.categoryName.toLowerCase().includes(q)
      )
    })
  }, [tickets, eventFilter, entryFilter, search])

  if (!currentUser || !canAccessModule(currentUser.role, 'tickets')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Ticket inventory is accessible only to Organizer and Admin accounts."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Tickets</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Global and event-filtered pass inventory. Sensitive payment and personal fields remain
            masked.
          </p>
        </div>
        {!backendConfigured && <Badge variant="preview">Demo Inventory</Badge>}
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center flex-1">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
            <Input
              placeholder="Search ticket ID, attendee, or zone"
              className="pl-10"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            className="h-10 rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
            aria-label="Filter tickets by event"
          >
            <option value="ALL">All events</option>
            {events.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </div>

        <Tabs
          value={entryFilter}
          onValueChange={(v) => setEntryFilter(v as 'ALL' | TicketInventoryItem['entryStatus'])}
        >
          <TabsList>
            <TabsTrigger value="ALL">All ({tickets.length})</TabsTrigger>
            <TabsTrigger value="NOT_ENTERED">Pending</TabsTrigger>
            <TabsTrigger value="PARTIALLY_ENTERED">Partial</TabsTrigger>
            <TabsTrigger value="CHECKED_IN">Checked In</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <Card className="overflow-hidden">
        {visible.length === 0 ? (
          <CardContent className="py-10 text-center text-sm text-tw-ink-muted">
            No ticket inventory records found for the active filters.
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-tw-border bg-tw-canvas text-tw-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ticket ID</th>
                  <th className="px-4 py-3 font-semibold">Attendee</th>
                  <th className="px-4 py-3 font-semibold">Event / Zone</th>
                  <th className="px-4 py-3 font-semibold">Entries</th>
                  <th className="px-4 py-3 font-semibold">Payment</th>
                  <th className="px-4 py-3 font-semibold">Entry Status</th>
                  <th className="px-4 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tw-border">
                {visible.map((t) => (
                  <tr key={t.id} className="hover:bg-tw-canvas/50">
                    <td className="px-4 py-3.5 font-mono font-semibold text-tw-ink">{t.id}</td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-tw-ink">{t.attendeeName}</p>
                      <p className="text-tw-ink-muted">{t.attendeePhone}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-tw-ink">{t.eventName}</p>
                      <p className="text-tw-ink-muted">
                        {t.zoneName} &bull; {t.categoryName}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 tw-tabular font-semibold text-tw-ink">
                      {t.entriesRemaining} / {t.peopleAllowed} left
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge variant={t.paymentStatus === 'PAID' ? 'published' : 'info'}>
                        {t.paymentStatus.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          t.entryStatus === 'CHECKED_IN'
                            ? 'published'
                            : t.entryStatus === 'PARTIALLY_ENTERED'
                              ? 'draft'
                              : 'neutral'
                        }
                      >
                        {t.entryStatus.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setSelectedTicket(t)}
                      >
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog open={Boolean(selectedTicket)} onOpenChange={(o) => !o && setSelectedTicket(null)}>
        <DialogContent>
          {selectedTicket ? (
            <>
              <DialogHeader>
                <DialogTitle>Ticket {selectedTicket.id}</DialogTitle>
                <DialogDescription>
                  Privacy-protected pass summary &bull; Sensitive gateway identifiers omitted
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4 space-y-3 text-xs">
                <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-2">
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Attendee</span>
                    <span className="font-semibold text-tw-ink">{selectedTicket.attendeeName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Contact (Masked)</span>
                    <span className="font-mono text-tw-ink">{selectedTicket.attendeePhone}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Event</span>
                    <span className="font-semibold text-tw-ink">{selectedTicket.eventName}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Zone &amp; Category</span>
                    <span className="font-semibold text-tw-ink">
                      {selectedTicket.zoneName} &bull; {selectedTicket.categoryName}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Allowed / Remaining</span>
                    <span className="tw-tabular font-semibold text-tw-ink">
                      {selectedTicket.peopleAllowed} allowed &bull; {selectedTicket.entriesRemaining}{' '}
                      remaining
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-tw-ink-muted">Valid Until</span>
                    <span className="font-semibold text-tw-ink">
                      {new Date(selectedTicket.validUntil).toLocaleString('en-IN')}
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-tw-ink-muted">Payment &amp; Entry</span>
                  <div className="flex gap-2">
                    <Badge variant="published">{selectedTicket.paymentStatus.replace('_', ' ')}</Badge>
                    <Badge variant="neutral">{selectedTicket.entryStatus.replace('_', ' ')}</Badge>
                  </div>
                </div>
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function FreeTicketsPage() {
  const {
    currentUser,
    events,
    zones,
    teamMembers,
    allocations,
    backendConfigured,
    allocateFreeTickets,
    returnFreeTickets,
    revertFreeAllocation,
  } = useAppSession()

  const canIssueAllocations =
    currentUser?.role === 'ORGANIZER' || currentUser?.role === 'ADMIN'

  const eligibleRecipients = useMemo(() => {
    if (!currentUser) return []
    return teamMembers.filter((m) => {
      if (currentUser.role === 'ORGANIZER') {
        return m.role === 'ADMIN' || m.role === 'SUB_ADMIN'
      }
      if (currentUser.role === 'ADMIN') {
        return m.role === 'SUB_ADMIN'
      }
      return false
    })
  }, [currentUser, teamMembers])

  const [eventId, setEventId] = useState(events[0]?.id ?? '')
  const eventZones = useMemo(() => zones.filter((z) => z.eventId === eventId), [zones, eventId])
  const [zoneId, setZoneId] = useState('')
  const [recipientId, setRecipientId] = useState(eligibleRecipients[0]?.id ?? '')
  const [quantity, setQuantity] = useState('5')
  const [returnInputs, setReturnInputs] = useState<Record<string, string>>({})
  const [feedback, setFeedback] = useState<{ tone: 'success' | 'error'; text: string } | null>(
    null
  )
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!eventId && events[0]?.id) setEventId(events[0].id)
  }, [events, eventId])

  useEffect(() => {
    if (!recipientId && eligibleRecipients[0]?.id) setRecipientId(eligibleRecipients[0].id)
  }, [eligibleRecipients, recipientId])

  if (!currentUser || !canAccessModule(currentUser.role, 'free_tickets')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Gate Staff accounts do not have access to complimentary ticket allocation."
      />
    )
  }

  const selectedZone = zoneId ? eventZones.find((z) => z.id === zoneId) : undefined
  const availableBalance = selectedZone
    ? selectedZone.available
    : eventZones.reduce((sum, z) => sum + Math.max(0, z.available), 0)

  const handleAllocate = async (e: React.FormEvent) => {
    e.preventDefault()
    setFeedback(null)
    const qty = Number(quantity)
    if (!eventId || !recipientId) {
      setFeedback({ tone: 'error', text: 'Select an event and a valid recipient account.' })
      return
    }
    setSubmitting(true)
    const res = await allocateFreeTickets({
      eventId,
      zoneId: zoneId || undefined,
      toMemberId: recipientId,
      quantity: qty,
    })
    setSubmitting(false)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Failed to allocate complimentary tickets.' })
      return
    }
    setQuantity('5')
    setFeedback({
      tone: 'success',
      text: `Allocated ${qty} complimentary ticket(s) (${backendConfigured ? 'Synced' : 'Local Only'}).`,
    })
  }

  const handleReturnUnused = async (allocId: string, maxUnused: number) => {
    const raw = returnInputs[allocId] ?? String(maxUnused)
    const qty = Number(raw)
    setFeedback(null)
    const res = await returnFreeTickets(allocId, qty)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Unable to return tickets.' })
      return
    }
    setFeedback({ tone: 'success', text: `Returned ${qty} unused ticket(s) to inventory.` })
  }

  const handleRevert = async (allocId: string) => {
    setFeedback(null)
    const res = await revertFreeAllocation(allocId)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Unable to revert allocation.' })
      return
    }
    setFeedback({ tone: 'success', text: 'Allocation reverted and unused tickets restored.' })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
          Free Ticket Allocation
        </h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Hierarchy: Organizer &rarr; Admin / Sub Admin &bull; Admin &rarr; Sub Admin &bull; Sub
          Admin returns unused passes.
        </p>
      </div>

      <StateBanner
        tone="warning"
        title={backendConfigured ? 'Allocation Synchronization' : 'Local-Only Allocation History'}
        description={
          backendConfigured
            ? 'Free-ticket allocations are dispatched to the configured server API.'
            : 'Per Ticketwale technical specs, complimentary ticket allocation history in offline/dev mode is stored locally in your browser and is not yet synchronized across devices.'
        }
      />

      {feedback && <StateBanner tone={feedback.tone} title={feedback.text} />}

      {canIssueAllocations && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Send className="h-4.5 w-4.5" />
              Issue Complimentary Tickets
            </CardTitle>
            <CardDescription>
              {currentUser.role === 'ORGANIZER'
                ? 'Organizer scope: issue allocations to Admin or Sub Admin accounts.'
                : 'Admin scope: issue allocations to Sub Admin accounts only.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {eligibleRecipients.length === 0 ? (
              <StateBanner
                tone="info"
                title="No eligible team recipients"
                description="Create at least one Admin or Sub Admin member in Team Management before issuing complimentary tickets."
              />
            ) : (
              <form onSubmit={handleAllocate} className="grid grid-cols-1 gap-4 md:grid-cols-4">
                <div>
                  <Label>Event</Label>
                  <select
                    value={eventId}
                    onChange={(e) => {
                      setEventId(e.target.value)
                      setZoneId('')
                    }}
                    className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
                  >
                    {events.map((evt) => (
                      <option key={evt.id} value={evt.id}>
                        {evt.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label>Zone (optional)</Label>
                  <select
                    value={zoneId}
                    onChange={(e) => setZoneId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
                  >
                    <option value="">Any event zone ({availableBalance} avail)</option>
                    {eventZones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name} ({z.available} avail)
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label>Recipient</Label>
                  <select
                    value={recipientId}
                    onChange={(e) => setRecipientId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
                  >
                    {eligibleRecipients.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} ({ROLE_LABELS[m.role]})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end gap-2">
                  <div className="flex-1">
                    <Label>Quantity (Avail: {availableBalance})</Label>
                    <Input
                      type="number"
                      min={1}
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </div>
                  <Button type="submit" disabled={submitting}>
                    <Plus className="h-4 w-4" />
                    {submitting ? 'Issuing...' : 'Issue'}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TicketCheck className="h-4.5 w-4.5" />
            Allocation Records ({allocations.length})
          </CardTitle>
          <CardDescription>
            {currentUser.role === 'SUB_ADMIN'
              ? 'Sub Admin scope: inspect received allocations and return unused inventory.'
              : 'Track complimentary allocations issued across Admin and Sub Admin tiers.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {allocations.length === 0 ? (
            <p className="text-sm text-tw-ink-muted">No complimentary ticket allocations recorded.</p>
          ) : (
            allocations.map((alloc) => {
              const unused = Math.max(
                0,
                alloc.quantity - alloc.usedQuantity - alloc.returnedQuantity
              )
              return (
                <div
                  key={alloc.id}
                  className="flex flex-col gap-3 rounded-xl border border-tw-border bg-tw-canvas p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          alloc.status === 'ACTIVE'
                            ? 'lime'
                            : alloc.status === 'RETURNED'
                              ? 'info'
                              : 'neutral'
                        }
                      >
                        {alloc.status}
                      </Badge>
                      <Badge variant={alloc.syncStatus === 'SYNCED' ? 'published' : 'preview'}>
                        {alloc.syncStatus === 'SYNCED' ? 'Server Synced' : 'Local Only'}
                      </Badge>
                    </div>
                    <p className="text-sm font-bold text-tw-ink">
                      {alloc.eventName}
                      {alloc.zoneName ? ` — ${alloc.zoneName}` : ''}
                    </p>
                    <p className="text-xs text-tw-ink-muted">
                      {alloc.fromName} ({ROLE_LABELS[alloc.fromRole]}) &rarr; {alloc.toName} (
                      {ROLE_LABELS[alloc.toRole]})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 tw-tabular text-xs">
                    <Badge variant="neutral">Issued: {alloc.quantity}</Badge>
                    <Badge variant="neutral">Used: {alloc.usedQuantity}</Badge>
                    <Badge variant="neutral">Returned: {alloc.returnedQuantity}</Badge>
                    <Badge variant="info">Unused: {unused}</Badge>

                    {alloc.status === 'ACTIVE' && unused > 0 && (
                      <div className="flex items-center gap-1.5 pl-1">
                        <Input
                          type="number"
                          min={1}
                          max={unused}
                          value={returnInputs[alloc.id] ?? String(unused)}
                          onChange={(e) =>
                            setReturnInputs((p) => ({ ...p, [alloc.id]: e.target.value }))
                          }
                          className="h-8 w-16 text-xs"
                          aria-label="Return unused quantity"
                        />
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void handleReturnUnused(alloc.id, unused)}
                        >
                          <Undo2 className="h-3.5 w-3.5" />
                          Return
                        </Button>
                      </div>
                    )}

                    {alloc.status === 'ACTIVE' && currentUser.role === 'ORGANIZER' && (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => void handleRevert(alloc.id)}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Revert
                      </Button>
                    )}
                  </div>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export function ScannerPage() {
  const { currentUser, backendConfigured, retryFetch } = useAppSession()
  const [mode, setMode] = useState<'qr' | 'manual'>('qr')
  const [rawQr, setRawQr] = useState('')
  const [manualCode, setManualCode] = useState('')
  const [scanResult, setScanResult] = useState<ApiPendingResult | VerifiedTicketPayload | null>(
    null
  )
  const [scanError, setScanError] = useState<string | null>(null)
  const [admitCount, setAdmitCount] = useState(1)
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
    }
  }, [])

  if (!currentUser || !canAccessModule(currentUser.role, 'scanner')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="QR entry scanning is available only to Sub Admin and Gate Staff accounts."
      />
    )
  }

  const toggleCamera = async () => {
    setCameraError(null)
    if (cameraActive) {
      streamRef.current?.getTracks().forEach((t) => t.stop())
      streamRef.current = null
      setCameraActive(false)
      return
    }
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is unavailable in this browser context. Use manual QR input.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      })
      streamRef.current = stream
      setCameraActive(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch {
      setCameraError('Camera permission denied or no camera device detected.')
    }
  }

  const handleReadQr = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!rawQr.trim()) return
    setScanError(null)
    setConfirmMessage(null)
    try {
      const res = await ticketwaleApi.scanner.validateQrPayload(rawQr.trim())
      setScanResult(res)
      if (!isPendingResult(res)) {
        setAdmitCount(1)
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to validate QR payload.')
    }
  }

  const handleVerifyManual = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!manualCode.trim()) return
    setScanError(null)
    setConfirmMessage(null)
    try {
      const res = await ticketwaleApi.scanner.verifyManualTicket(manualCode.trim())
      setScanResult(res)
      if (!isPendingResult(res)) {
        setAdmitCount(1)
      }
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Unable to verify ticket code.')
    }
  }

  const handleConfirmEntry = async () => {
    if (!scanResult || isPendingResult(scanResult) || scanResult.status !== 'VALID') return
    if (confirming) return
    setConfirming(true)
    setScanError(null)
    try {
      const res = await ticketwaleApi.scanner.confirmEntry(scanResult.ticketId, admitCount)
      setConfirmMessage(
        `Entry confirmed for ${admitCount} attendee(s). Remaining entries: ${res.entriesRemaining}.`
      )
      setScanResult({
        ...scanResult,
        entriesRemaining: res.entriesRemaining,
        status: res.entriesRemaining === 0 ? 'ALREADY_USED' : 'VALID',
      })
      await retryFetch()
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to confirm entry.')
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
            QR Scanner
          </h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Gate verification workspace for {ROLE_LABELS[currentUser.role]}.
          </p>
        </div>

        <Tabs value={mode} onValueChange={(v) => setMode(v as 'qr' | 'manual')}>
          <TabsList>
            <TabsTrigger value="qr">
              <QrCode className="h-3.5 w-3.5 mr-1.5" />
              QR Scan
            </TabsTrigger>
            <TabsTrigger value="manual">
              <Keyboard className="h-3.5 w-3.5 mr-1.5" />
              Manual Verification
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {!backendConfigured && (
        <StateBanner
          tone="warning"
          title="Backend QR Validation API Pending"
          description="This scanner reads raw QR payloads / manual ticket IDs only. Ticket verification and entry confirmation remain strictly disabled until the backend validation endpoint responds."
        />
      )}

      {scanError && <StateBanner tone="error" title={scanError} />}
      {confirmMessage && <StateBanner tone="success" title={confirmMessage} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              {mode === 'qr' ? (
                <>
                  <QrCode className="h-4.5 w-4.5" />
                  Capture QR Ticket Payload
                </>
              ) : (
                <>
                  <Keyboard className="h-4.5 w-4.5" />
                  Manual Ticket Lookup
                </>
              )}
            </CardTitle>
            <CardDescription>
              {mode === 'qr'
                ? 'Start the camera viewfinder or paste a scanned QR payload string.'
                : 'Enter a printed or attendee-provided Ticket ID (e.g. TWT_904182).'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {mode === 'qr' ? (
              <>
                <div className="overflow-hidden rounded-2xl border border-tw-border bg-tw-charcoal p-4 text-center text-white">
                  {cameraActive ? (
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="h-48 w-full rounded-xl object-cover"
                    />
                  ) : (
                    <div className="flex h-44 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-tw-lime/60 text-neutral-300">
                      <Camera className="h-7 w-7 text-tw-lime" />
                      <p className="text-xs font-medium">
                        Align ticket QR inside the lime viewfinder frame
                      </p>
                    </div>
                  )}
                  <div className="mt-3 flex justify-center">
                    <Button type="button" size="sm" variant="secondary" onClick={toggleCamera}>
                      {cameraActive ? (
                        <>
                          <VideoOff className="h-3.5 w-3.5" />
                          Stop Camera Preview
                        </>
                      ) : (
                        <>
                          <Camera className="h-3.5 w-3.5" />
                          Enable Camera Preview
                        </>
                      )}
                    </Button>
                  </div>
                </div>
                {cameraError && <p className="text-xs text-red-700 font-medium">{cameraError}</p>}

                <form onSubmit={handleReadQr} className="space-y-3">
                  <div>
                    <Label htmlFor="raw-qr-input">Raw QR Data</Label>
                    <Input
                      id="raw-qr-input"
                      value={rawQr}
                      onChange={(e) => setRawQr(e.target.value)}
                      placeholder="Enter or paste scanned QR string"
                      className="font-mono"
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    Submit QR Payload
                  </Button>
                </form>
              </>
            ) : (
              <form onSubmit={handleVerifyManual} className="space-y-4">
                <div>
                  <Label htmlFor="manual-ticket-id">Ticket Code *</Label>
                  <Input
                    id="manual-ticket-id"
                    value={manualCode}
                    onChange={(e) => setManualCode(e.target.value)}
                    placeholder="e.g., TWT_904182"
                    className="font-mono uppercase"
                  />
                </div>
                <Button type="submit" className="w-full">
                  Verify Ticket Code
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Ticket Verification</CardTitle>
            <CardDescription>
              Never displays a ticket as admitted without an authoritative server confirmation.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!scanResult ? (
              <p className="py-12 text-center text-xs text-tw-ink-muted">
                Waiting for QR scan payload or manual ticket lookup...
              </p>
            ) : isPendingResult(scanResult) ? (
              <div className="space-y-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-950">
                <div className="flex items-center justify-between gap-2">
                  <Badge variant="draft">{scanResult.status}</Badge>
                  <span className="font-mono font-semibold truncate">{scanResult.rawPayload}</span>
                </div>
                <p className="leading-relaxed">{scanResult.message}</p>
                <div className="rounded-lg border border-amber-200 bg-white/80 p-3 text-[11px] text-tw-ink-muted space-y-1">
                  <p className="font-semibold text-tw-ink">Required Server Verification Fields:</p>
                  <p>Event / Zone &bull; Attendee Identity &bull; Remaining Entries &bull; Expiration</p>
                </div>
                <Button type="button" disabled className="w-full">
                  Confirm Entry (Disabled — Awaiting Validation API)
                </Button>
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div className="flex items-center justify-between">
                  <Badge
                    variant={
                      scanResult.status === 'VALID'
                        ? 'published'
                        : scanResult.status === 'ALREADY_USED'
                          ? 'draft'
                          : 'danger'
                    }
                  >
                    {scanResult.status.replace('_', ' ')}
                  </Badge>
                  <span className="font-mono font-semibold text-tw-ink">{scanResult.ticketId}</span>
                </div>

                <div className="rounded-xl border border-tw-border bg-tw-canvas p-4 space-y-2">
                  <p className="text-sm font-bold text-tw-ink">{scanResult.eventName}</p>
                  <p className="text-tw-ink-muted">
                    {scanResult.zoneName} &bull; {scanResult.categoryName}
                  </p>
                  <div className="border-t border-tw-border pt-2 flex justify-between">
                    <span className="text-tw-ink-muted">Ticket holder</span>
                    <span className="font-semibold text-tw-ink">
                      {scanResult.holderName} ({scanResult.holderPhoneMasked})
                    </span>
                  </div>
                  <div className="flex justify-between tw-tabular">
                    <span className="text-tw-ink-muted">Entries remaining</span>
                    <span className="font-bold text-tw-ink">
                      {scanResult.entriesRemaining} / {scanResult.peopleAllowed}
                    </span>
                  </div>
                </div>

                {scanResult.status === 'VALID' && scanResult.entriesRemaining > 0 && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between rounded-xl border border-tw-border bg-white px-4 py-2.5">
                      <span className="font-semibold text-tw-ink">People to admit</span>
                      <div className="flex items-center gap-2 tw-tabular">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={admitCount <= 1}
                          onClick={() => setAdmitCount((c) => Math.max(1, c - 1))}
                        >
                          -
                        </Button>
                        <span className="w-8 text-center font-bold">{admitCount}</span>
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={admitCount >= scanResult.entriesRemaining}
                          onClick={() =>
                            setAdmitCount((c) => Math.min(scanResult.entriesRemaining, c + 1))
                          }
                        >
                          +
                        </Button>
                      </div>
                    </div>
                    <Button
                      type="button"
                      className="w-full"
                      disabled={confirming}
                      onClick={handleConfirmEntry}
                    >
                      {confirming ? 'Confirming...' : `Confirm Entry (${admitCount})`}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function ScanHistoryPage() {
  const { currentUser, scanHistory } = useAppSession()

  if (!currentUser || !canAccessModule(currentUser.role, 'scan_history')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Scan history is restricted to Sub Admin and Gate Staff accounts."
      />
    )
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
          Scan History
        </h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Recorded venue check-in attempts appear once backend ticket validation returns live
          confirmations.
        </p>
      </div>

      <Card className="overflow-hidden">
        {scanHistory.length === 0 ? (
          <CardContent className="py-12 text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-tw-canvas text-tw-ink-muted">
              <History className="h-6 w-6" />
            </div>
            <p className="text-sm font-semibold text-tw-ink">No confirmed scan records</p>
            <p className="text-xs text-tw-ink-muted max-w-md mx-auto">
              Validation logs remain empty until the live QR validation API returns confirmed
              check-in responses.
            </p>
          </CardContent>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-tw-border bg-tw-canvas text-tw-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ticket ID</th>
                  <th className="px-4 py-3 font-semibold">Holder</th>
                  <th className="px-4 py-3 font-semibold">Event / Zone</th>
                  <th className="px-4 py-3 font-semibold">Admitted</th>
                  <th className="px-4 py-3 font-semibold">Operator</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tw-border">
                {scanHistory.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5 font-mono font-semibold text-tw-ink">
                      {item.ticketId}
                    </td>
                    <td className="px-4 py-3.5 font-semibold text-tw-ink">{item.holderName}</td>
                    <td className="px-4 py-3.5 text-tw-ink-muted">
                      {item.eventName} &bull; {item.zoneName}
                    </td>
                    <td className="px-4 py-3.5 tw-tabular font-semibold text-tw-ink">
                      {item.admittedCount}
                    </td>
                    <td className="px-4 py-3.5 text-tw-ink-muted">{item.operatorName}</td>
                    <td className="px-4 py-3.5">
                      <Badge variant={item.status === 'CONFIRMED' ? 'published' : 'danger'}>
                        {item.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  )
}

export function SettingsPage() {
  const { currentUser, backendConfigured, changeOwnPassword, updateOwnProfile, logout } =
    useAppSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const [changePwOpen, setChangePwOpen] = useState(false)
  const [editProfileOpen, setEditProfileOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [pwFeedback, setPwFeedback] = useState<{ tone: 'info' | 'success' | 'error'; text: string } | null>(
    null
  )
  const [pwSaving, setPwSaving] = useState(false)
  const [profileForm, setProfileForm] = useState({
    name: currentUser?.name ?? '',
    phone: currentUser?.phone ?? '',
  })
  const [profileFeedback, setProfileFeedback] = useState<{
    tone: 'success' | 'error'
    text: string
  } | null>(null)
  const [profileSaving, setProfileSaving] = useState(false)
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null)

  useEffect(() => {
    if (searchParams.get('action') === 'change-password') {
      setPwFeedback(null)
      setChangePwOpen(true)
      setSearchParams({}, { replace: true })
    }
  }, [searchParams, setSearchParams])

  if (!currentUser) return null

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText('support@ticketwale.live')
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!pwForm.current || pwForm.next.length < 8 || pwForm.next !== pwForm.confirm) {
      setPwFeedback({
        tone: 'error',
        text: 'Enter your current password and ensure new passwords match (minimum 8 characters).',
      })
      return
    }
    setPwSaving(true)
    const res = await changeOwnPassword(pwForm.current, pwForm.next)
    setPwSaving(false)
    if (!res.ok) {
      setPwFeedback({ tone: 'error', text: res.error ?? 'Failed to update password.' })
      return
    }
    setPwForm({ current: '', next: '', confirm: '' })
    setPwFeedback({
      tone: 'success',
      text: res.message ?? 'Password updated and persisted.',
    })
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setProfileFeedback(null)
    setProfileSaving(true)
    const res = await updateOwnProfile(profileForm)
    setProfileSaving(false)
    if (!res.ok) {
      setProfileFeedback({ tone: 'error', text: res.error ?? 'Failed to save profile.' })
      return
    }
    setProfileFeedback({ tone: 'success', text: 'Profile updated successfully.' })
  }

  const handleRequestDeletionApi = async () => {
    if (!backendConfigured) return
    try {
      const res = await ticketwaleApi.profile.requestDeletion('User requested account deletion from Settings.')
      setDeleteNotice(res.message)
    } catch (err) {
      setDeleteNotice(err instanceof Error ? err.message : 'Unable to submit server request.')
    }
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Settings</h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Profile details, account security, and session preferences.
        </p>
      </div>

      {currentUser.mustChangePassword && (
        <StateBanner
          tone="warning"
          title="Default development password active"
          description="Change your initial demo password before deploying or using this account in production."
          action={
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setPwFeedback(null)
                setChangePwOpen(true)
              }}
            >
              Change password
            </Button>
          }
        />
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="overflow-hidden lg:col-span-5">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-tw-border bg-tw-canvas text-sm font-bold text-tw-ink">
                  {getInitials(currentUser.name)}
                </div>
                <div>
                  <p className="text-base font-bold text-tw-ink">{currentUser.name}</p>
                  <p className="text-xs text-tw-ink-muted">{currentUser.email}</p>
                  {currentUser.phone ? (
                    <p className="text-xs text-tw-ink-muted">{currentUser.phone}</p>
                  ) : null}
                </div>
              </div>
              <Button
                variant="secondary"
                size="icon"
                aria-label="Edit profile"
                onClick={() => {
                  setProfileForm({ name: currentUser.name, phone: currentUser.phone })
                  setProfileFeedback(null)
                  setEditProfileOpen(true)
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="rounded-xl bg-tw-lime py-2 text-center text-xs font-extrabold uppercase tracking-wider text-tw-ink">
              {ROLE_LABELS[currentUser.role]}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4 lg:col-span-7">
          <Card className="divide-y divide-tw-border overflow-hidden">
            <button
              type="button"
              onClick={() => setDeleteOpen(true)}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <Trash2 className="h-4 w-4 text-tw-ink-muted" />
                Delete account
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setPwFeedback(null)
                setChangePwOpen(true)
              }}
              className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-medium text-tw-ink hover:bg-tw-canvas"
            >
              <span className="flex items-center gap-3">
                <KeyRound className="h-4 w-4 text-tw-ink-muted" />
                Change Password
              </span>
            </button>
            <div className="flex items-center justify-between px-5 py-4 text-sm">
              <span className="font-medium text-tw-ink">App version</span>
              <span className="font-mono text-xs text-tw-ink-muted">1.0.3(14)</span>
            </div>
          </Card>

          <Button
            variant="secondary"
            className="w-full text-red-700 hover:bg-red-50 hover:text-red-800"
            onClick={logout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </div>
      </div>

      {/* Edit Profile Modal */}
      <Dialog open={editProfileOpen} onOpenChange={setEditProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Profile</DialogTitle>
            <DialogDescription>Update your account display name and contact phone.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSaveProfile} className="mt-4 space-y-3">
            {profileFeedback && <StateBanner tone={profileFeedback.tone} title={profileFeedback.text} />}
            <div>
              <Label>Full name</Label>
              <Input
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Phone number</Label>
              <Input
                placeholder="+91 98765 43210"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditProfileOpen(false)}>
                Close
              </Button>
              <Button type="submit" disabled={profileSaving}>
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Change Password Modal */}
      <Dialog open={changePwOpen} onOpenChange={setChangePwOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Change Password</DialogTitle>
            <DialogDescription>Update your account credentials.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleChangePw} className="mt-4 space-y-3">
            {pwFeedback ? <StateBanner tone={pwFeedback.tone} title={pwFeedback.text} /> : null}
            <div>
              <Label>Current Password</Label>
              <Input
                type="password"
                value={pwForm.current}
                onChange={(e) => setPwForm((p) => ({ ...p, current: e.target.value }))}
              />
            </div>
            <div>
              <Label>New Password</Label>
              <Input
                type="password"
                value={pwForm.next}
                onChange={(e) => setPwForm((p) => ({ ...p, next: e.target.value }))}
              />
            </div>
            <div>
              <Label>Confirm Password</Label>
              <Input
                type="password"
                value={pwForm.confirm}
                onChange={(e) => setPwForm((p) => ({ ...p, confirm: e.target.value }))}
              />
            </div>
            <Button type="submit" className="w-full" disabled={pwSaving}>
              {pwSaving ? 'Updating...' : 'Change password'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* Request Account Deletion Modal */}
      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Request Account Deletion</DialogTitle>
            <DialogDescription>How it works</DialogDescription>
          </DialogHeader>
          <div className="mt-3 space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Account deletion is handled by our support team. Send us an email to request
                deletion of your Ticketwale account.
              </span>
            </div>
            {deleteNotice && <StateBanner tone="info" title={deleteNotice} />}
            <div className="rounded-xl border border-tw-border bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-tw-ink-muted">Support email</p>
                  <p className="font-mono text-sm font-semibold text-tw-ink">
                    support@ticketwale.live
                  </p>
                </div>
                <Button variant="secondary" size="icon" onClick={handleCopy}>
                  {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              {backendConfigured && (
                <Button
                  type="button"
                  variant="secondary"
                  className="w-full"
                  onClick={handleRequestDeletionApi}
                >
                  Submit Deletion Request via API
                </Button>
              )}
              <Button asChild className="w-full">
                <a
                  href={`mailto:support@ticketwale.live?subject=${encodeURIComponent(
                    'Ticketwale Account Deletion Request'
                  )}`}
                >
                  <Mail className="h-4 w-4" />
                  Compose deletion request
                </a>
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
