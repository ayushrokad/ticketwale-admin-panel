import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BarChart3,
  Camera,
  Flashlight,
  History,
  Home,
  Keyboard,
  Layers,
  Plus,
  QrCode,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  SwitchCamera,
  Ticket,
  TicketCheck,
  Undo2,
  VideoOff,
} from 'lucide-react'
import { ServiceUnavailableState } from '@/components/shared/ServiceUnavailableState'
import { StateBanner } from '@/components/shared/StateBanner'
import { KpiCard } from '@/components/shared/KpiCard'
import { VerificationOutcomeCard } from '@/components/shared/VerificationOutcomeCard'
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
import { canAccessModule, getRoleHomeRoute, ROLE_LABELS } from '@/lib/permissions'
import { ticketwaleApi } from '@/services/ticketwaleApi'
import { formatCurrencyINR, formatNumber } from '@/lib/utils'
import type {
  ApiPendingResult,
  EventRecord,
  TicketInventoryItem,
  VerifiedTicketPayload,
} from '@/types/ticketwale'

function isServiceUnavailable(
  value: ApiPendingResult | VerifiedTicketPayload | null
): value is ApiPendingResult {
  return Boolean(value && 'status' in value && value.status === 'SERVICE_UNAVAILABLE')
}

export function AnalyticsPage() {
  const { currentUser, events, zones, allocations, backendConfigured, retryFetch } =
    useAppSession()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedEvent, setSelectedEvent] = useState<EventRecord | null>(null)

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

  const totalCapacity = zones.reduce((acc, z) => acc + z.capacity, 0)
  const totalSold = zones.reduce((acc, z) => acc + z.sold, 0)
  const totalAvailable = zones.reduce((acc, z) => acc + z.available, 0)
  const totalHold = zones.reduce((acc, z) => acc + z.hold, 0)
  const totalFree = allocations
    .filter((a) => a.status === 'ACTIVE')
    .reduce((acc, a) => acc + a.quantity, 0)
  const negativeZonesCount = zones.filter((z) => z.available < 0).length

  const selectedEventZones = selectedEvent
    ? zones.filter((z) => z.eventId === selectedEvent.id)
    : []

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">Analytics</h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Organization-wide event and zone performance (Organizer exclusive).
          </p>
        </div>
        <div className="flex items-center gap-2">
          {!backendConfigured && <Badge variant="preview">Workspace Summary</Badge>}
          <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </Button>
        </div>
      </div>

      {negativeZonesCount > 0 && (
        <StateBanner
          tone="error"
          title="Anomalous Negative Zone Availability Detected"
          description={`${negativeZonesCount} zone(s) report negative remaining inventory. Values are preserved exactly as reported for audit rather than silently clamped to zero.`}
        />
      )}

      {/* Page 18 — Full Summary Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        <KpiCard label="Events" value={formatNumber(events.length)} icon={BarChart3} highlight />
        <KpiCard label="Zones" value={formatNumber(zones.length)} icon={Layers} />
        <KpiCard label="Capacity" value={formatNumber(totalCapacity)} icon={Layers} />
        <KpiCard label="Sold" value={formatNumber(totalSold)} icon={Ticket} />
        <KpiCard
          label="Available"
          value={formatNumber(totalAvailable)}
          icon={TicketCheck}
        />
        <KpiCard label="Reserved" value={formatNumber(totalHold)} icon={Ticket} />
        <KpiCard label="Free Tickets" value={formatNumber(totalFree)} icon={Send} />
      </div>

      <div className="relative max-w-sm">
        <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
        <Input
          placeholder="Search event analytics"
          className="pl-10"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <div className="space-y-3">
        <p className="text-xs font-semibold uppercase tracking-wider text-tw-ink-muted">
          Event Performance ({filteredEvents.length} total &bull; Select an event to inspect Zone
          Analytics)
        </p>
        {filteredEvents.length === 0 ? (
          <Card>
            <CardContent className="py-10 text-center text-sm text-tw-ink-muted">
              No analytics records available yet.
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {filteredEvents.map((evt) => {
              const evtZones = zones.filter((z) => z.eventId === evt.id)
              const capacity = evtZones.reduce((acc, z) => acc + z.capacity, 0)
              const sold = evtZones.reduce((acc, z) => acc + z.sold, 0)
              const available = evtZones.reduce((acc, z) => acc + z.available, 0)
              const hold = evtZones.reduce((acc, z) => acc + z.hold, 0)
              const freeAllocated = allocations
                .filter((a) => a.eventId === evt.id && a.status === 'ACTIVE')
                .reduce((acc, a) => acc + a.quantity, 0)
              const hasAnomaly = evtZones.some((z) => z.available < 0) || available < 0

              return (
                <Card
                  key={evt.id}
                  onClick={() => setSelectedEvent(evt)}
                  className={`cursor-pointer transition-colors hover:border-tw-charcoal ${
                    hasAnomaly ? 'border-red-300' : ''
                  }`}
                >
                  <CardContent className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-tw-ink">{evt.name}</p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <Badge variant={evt.status === 'PUBLISHED' ? 'published' : 'draft'}>
                            {evt.status}
                          </Badge>
                          <Badge variant="neutral">{evtZones.length} Zones</Badge>
                          {hasAnomaly && <Badge variant="danger">Negative Avail</Badge>}
                        </div>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={(e) => {
                          e.stopPropagation()
                          setSelectedEvent(evt)
                        }}
                      >
                        Zone Analytics
                      </Button>
                    </div>

                    <div className="grid grid-cols-5 gap-2 rounded-xl border border-tw-border bg-tw-canvas p-3 text-center text-xs tw-tabular">
                      <div>
                        <span className="text-tw-ink-muted block text-[10px]">Capacity</span>
                        <strong className="text-tw-ink">{formatNumber(capacity)}</strong>
                      </div>
                      <div>
                        <span className="text-tw-ink-muted block text-[10px]">Sold</span>
                        <strong className="text-tw-ink">{formatNumber(sold)}</strong>
                      </div>
                      <div>
                        <span className="text-tw-ink-muted block text-[10px]">Available</span>
                        <strong className={available < 0 ? 'text-red-700' : 'text-tw-ink'}>
                          {formatNumber(available)}
                        </strong>
                      </div>
                      <div>
                        <span className="text-tw-ink-muted block text-[10px]">Reserved</span>
                        <strong className="text-tw-ink">{formatNumber(hold)}</strong>
                      </div>
                      <div>
                        <span className="text-tw-ink-muted block text-[10px]">Free</span>
                        <strong className="text-tw-ink">{formatNumber(freeAllocated)}</strong>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>

      {/* Page 18 — Event Zone Analytics Bottom Sheet / Drawer */}
      <Dialog open={Boolean(selectedEvent)} onOpenChange={(o) => !o && setSelectedEvent(null)}>
        <DialogContent className="max-w-3xl max-h-[85dvh] overflow-y-auto">
          {selectedEvent ? (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2">
                  <DialogTitle>{selectedEvent.name} — Zone Analytics</DialogTitle>
                  <Badge variant={selectedEvent.status === 'PUBLISHED' ? 'published' : 'draft'}>
                    {selectedEvent.status}
                  </Badge>
                </div>
                <DialogDescription>
                  Zone-by-zone sales, held seats, and remaining capacity breakdown.
                </DialogDescription>
              </DialogHeader>

              <div className="mt-4 space-y-3">
                {selectedEventZones.length === 0 ? (
                  <p className="py-6 text-center text-xs text-tw-ink-muted">
                    No zones configured for this event yet.
                  </p>
                ) : (
                  selectedEventZones.map((zone) => {
                    const neg = zone.available < 0
                    return (
                      <div
                        key={zone.id}
                        className={`rounded-2xl border p-4 space-y-3 ${
                          neg ? 'border-red-300 bg-red-50/40' : 'border-tw-border bg-tw-canvas'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-bold text-tw-ink">{zone.name}</span>
                            <Badge variant={zone.categories.some((c) => c.isActive) ? 'published' : 'neutral'}>
                              {zone.categories.some((c) => c.isActive) ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>
                          {neg && (
                            <Badge variant="danger">
                              <AlertTriangle className="h-3 w-3" />
                              Negative Availability: {zone.available}
                            </Badge>
                          )}
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs tw-tabular sm:grid-cols-4">
                          <div>
                            <span className="text-tw-ink-muted block">Capacity</span>
                            <strong>{formatNumber(zone.capacity)}</strong>
                          </div>
                          <div>
                            <span className="text-tw-ink-muted block">Sold</span>
                            <strong>{formatNumber(zone.sold)}</strong>
                          </div>
                          <div>
                            <span className="text-tw-ink-muted block">Hold</span>
                            <strong>{formatNumber(zone.hold)}</strong>
                          </div>
                          <div>
                            <span className="text-tw-ink-muted block">Available</span>
                            <strong className={neg ? 'text-red-700' : undefined}>
                              {formatNumber(zone.available)}
                            </strong>
                          </div>
                        </div>

                        {zone.categories.length > 0 && (
                          <div className="border-t border-tw-border pt-2.5 space-y-1">
                            {zone.categories.map((cat) => (
                              <div
                                key={cat.id}
                                className="flex items-center justify-between text-[11px] text-tw-ink-muted tw-tabular"
                              >
                                <span>
                                  {cat.name} ({cat.ticketType} &bull;{' '}
                                  {formatCurrencyINR(cat.price)})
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
              </div>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  )
}

export function TicketsPage() {
  const navigate = useNavigate()
  const { currentUser, tickets, events, backendConfigured } = useAppSession()
  const [eventFilter, setEventFilter] = useState('ALL')
  const [entryFilter, setEntryFilter] = useState<'ALL' | TicketInventoryItem['entryStatus']>('ALL')
  const [search, setSearch] = useState('')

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
            Global and event-filtered pass inventory. Click any pass to open detailed Ticket
            Details.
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
                  <tr
                    key={t.id}
                    onClick={() => navigate(`/tickets/${t.id}`)}
                    className="cursor-pointer hover:bg-tw-canvas/60"
                  >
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
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/tickets/${t.id}`)
                        }}
                      >
                        View Details
                      </Button>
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
    if (submitting) return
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
    setFeedback({ tone: 'success', text: `Returned ${qty} unused ticket(s) to zone inventory.` })
  }

  const handleRevert = async (allocId: string) => {
    setFeedback(null)
    const res = await revertFreeAllocation(allocId)
    if (!res.ok) {
      setFeedback({ tone: 'error', text: res.error ?? 'Unable to revert allocation.' })
      return
    }
    setFeedback({ tone: 'success', text: 'Allocation reverted and unused passes restored.' })
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
          Free Ticket Allocation
        </h1>
        <p className="mt-1 text-sm text-tw-ink-muted">
          Organizer issues to Admin &amp; Sub Admin (and can revert); Admin issues to Sub Admin
          &amp; returns received passes; Sub Admin views history &amp; returns unused tickets.
        </p>
      </div>

      <StateBanner
        tone="warning"
        title={backendConfigured ? 'Complimentary Allocation Ledger' : 'Local-Only Allocation History'}
        description={
          backendConfigured
            ? 'Free-ticket allocations are dispatched to the configured server.'
            : 'Allocation history is stored locally on this device and is not yet synchronized across devices.'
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
                ? 'Organizer scope: assign to Admin or Sub Admin accounts.'
                : 'Admin scope: assign to Sub Admin accounts (and return received allocations below).'}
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
            Allocation &amp; Return History ({allocations.length})
          </CardTitle>
          <CardDescription>
            {currentUser.role === 'SUB_ADMIN'
              ? 'Sub Admin scope: inspect received allocations and return unused inventory.'
              : currentUser.role === 'ADMIN'
                ? 'Admin scope: inspect issued & received allocations and return unused passes.'
                : 'Organizer scope: track complimentary allocations and revert active issues.'}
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
              const canReturnThis =
                alloc.status === 'ACTIVE' &&
                unused > 0 &&
                (currentUser.role === 'SUB_ADMIN' ||
                  (currentUser.role === 'ADMIN' && alloc.toRole === 'ADMIN') ||
                  currentUser.role === 'ORGANIZER')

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

                    {canReturnThis && (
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
  const navigate = useNavigate()
  const { currentUser, isOnline, retryFetch } = useAppSession()
  const [rawQr, setRawQr] = useState('')
  const [scanResult, setScanResult] = useState<ApiPendingResult | VerifiedTicketPayload | null>(
    null
  )
  const [scanError, setScanError] = useState<string | null>(null)
  const [admitCount, setAdmitCount] = useState(1)
  const [confirmMessage, setConfirmMessage] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment')
  const [torchOn, setTorchOn] = useState(false)
  const [cameraError, setCameraError] = useState<string | null>(null)
  const lastScannedRef = useRef<string | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraActive(false)
    setTorchOn(false)
  }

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

  const startCamera = async (modeToUse: 'environment' | 'user') => {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is unavailable in this browser. Enter QR data manually below.')
      return
    }
    try {
      stopCamera()
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: modeToUse },
      })
      streamRef.current = stream
      setCameraActive(true)
      if (videoRef.current) {
        videoRef.current.srcObject = stream
      }
    } catch {
      setCameraError('Camera permission denied or no hardware camera detected.')
    }
  }

  const handleToggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const nextTorch = !torchOn
    try {
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      })
      setTorchOn(nextTorch)
    } catch {
      setCameraError('Flashlight control is not supported on this device camera.')
    }
  }

  const handleSwitchCamera = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment'
    setFacingMode(next)
    if (cameraActive) {
      void startCamera(next)
    }
  }

  const submitQr = async (payloadText: string) => {
    const clean = payloadText.trim()
    if (!clean) return
    // Pause while result sheet is open or ignore immediate duplicate frames
    if (scanResult && lastScannedRef.current === clean) return
    lastScannedRef.current = clean
    setScanError(null)
    setConfirmMessage(null)

    if (!isOnline) {
      setScanResult({
        ticketId: clean,
        eventId: '',
        eventName: '',
        zoneName: '',
        categoryName: '',
        holderName: '',
        holderPhoneMasked: '',
        peopleAllowed: 0,
        entriesRemaining: 0,
        validUntil: new Date().toISOString(),
        status: 'NETWORK_ERROR',
        message: 'Device appears offline. Check connectivity and retry validation.',
      })
      return
    }

    try {
      const res = await ticketwaleApi.scanner.validateQrPayload(clean)
      setScanResult(res)
      if (!isServiceUnavailable(res)) {
        setAdmitCount(1)
      }
    } catch (err) {
      setScanResult({
        ticketId: clean,
        eventId: '',
        eventName: '',
        zoneName: '',
        categoryName: '',
        holderName: '',
        holderPhoneMasked: '',
        peopleAllowed: 0,
        entriesRemaining: 0,
        validUntil: new Date().toISOString(),
        status: 'NETWORK_ERROR',
        message: err instanceof Error ? err.message : 'Unable to reach ticket validation server.',
      })
    }
  }

  const handleConfirmEntry = async () => {
    if (!scanResult || isServiceUnavailable(scanResult) || scanResult.status !== 'VALID' || confirming) {
      return
    }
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

  const handleScanAnother = () => {
    lastScannedRef.current = null
    setScanResult(null)
    setConfirmMessage(null)
    setRawQr('')
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
            Ticket Scanner
          </h1>
          <p className="mt-1 text-sm text-tw-ink-muted">
            Gate verification workspace for {ROLE_LABELS[currentUser.role]}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={() => navigate('/scanner/manual')}>
            <Keyboard className="h-3.5 w-3.5" />
            Manual Verification
          </Button>
          <Button variant="secondary" size="sm" onClick={() => navigate('/scanner/history')}>
            <History className="h-3.5 w-3.5" />
            Scan History
          </Button>
        </div>
      </div>

      {scanError && <StateBanner tone="error" title={scanError} />}
      {confirmMessage && <StateBanner tone="success" title={confirmMessage} />}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <QrCode className="h-4.5 w-4.5" />
              Camera Viewfinder &amp; QR Capture
            </CardTitle>
            <CardDescription>
              Detects one ticket QR at a time and pauses automatically while verification is open.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-hidden rounded-2xl border border-tw-border bg-tw-charcoal p-4 text-center text-white">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="h-52 w-full rounded-xl object-cover"
                />
              ) : (
                <div className="flex h-48 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-tw-lime/70 text-neutral-300">
                  <QrCode className="h-8 w-8 text-tw-lime" />
                  <p className="text-xs font-medium">
                    Align ticket QR inside the lime viewfinder frame
                  </p>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={() => (cameraActive ? stopCamera() : void startCamera(facingMode))}
                >
                  {cameraActive ? (
                    <>
                      <VideoOff className="h-3.5 w-3.5" />
                      Stop Camera
                    </>
                  ) : (
                    <>
                      <Camera className="h-3.5 w-3.5" />
                      Start Camera
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={!cameraActive}
                  onClick={() => void handleToggleTorch()}
                >
                  <Flashlight className="h-3.5 w-3.5" />
                  {torchOn ? 'Flash Off' : 'Flashlight'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleSwitchCamera}
                >
                  <SwitchCamera className="h-3.5 w-3.5" />
                  Switch Camera
                </Button>
              </div>
            </div>

            {cameraError && <p className="text-xs text-red-700 font-medium">{cameraError}</p>}

            <form
              onSubmit={(e) => {
                e.preventDefault()
                void submitQr(rawQr)
              }}
              className="space-y-3"
            >
              <div>
                <Label htmlFor="raw-qr-input">Raw QR Data Input</Label>
                <Input
                  id="raw-qr-input"
                  value={rawQr}
                  onChange={(e) => setRawQr(e.target.value)}
                  placeholder="Scan or paste QR code string"
                  className="font-mono"
                />
              </div>
              <Button type="submit" size="lg" className="w-full" disabled={Boolean(scanResult)}>
                {scanResult ? 'Scanning Paused (Clear Sheet Below)' : 'Inspect QR Payload'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Validation Outcome</CardTitle>
            <CardDescription>
              Authoritative server response &bull; Entry confirmation requires server verification
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!scanResult ? (
              <p className="py-12 text-center text-xs text-tw-ink-muted">
                Waiting for scan payload...
              </p>
            ) : isServiceUnavailable(scanResult) ? (
              <div className="space-y-4">
                <div className="rounded-xl border border-tw-border bg-tw-canvas px-4 py-3 text-xs">
                  <span className="text-tw-ink-muted block text-[11px]">Captured Raw QR Data</span>
                  <span className="font-mono font-semibold text-tw-ink break-all">
                    {scanResult.rawPayload}
                  </span>
                </div>
                <ServiceUnavailableState
                  variant="scanner"
                  customDescription={scanResult.message}
                  onBack={handleScanAnother}
                  onRetry={() => {
                    const last = lastScannedRef.current
                    lastScannedRef.current = null
                    if (last) void submitQr(last)
                  }}
                />
              </div>
            ) : (
              <VerificationOutcomeCard
                result={scanResult}
                admitCount={admitCount}
                onChangeAdmitCount={setAdmitCount}
                confirming={confirming}
                onConfirmEntry={() => void handleConfirmEntry()}
                onScanAnother={handleScanAnother}
                onRetryNetwork={() => {
                  const last = lastScannedRef.current
                  lastScannedRef.current = null
                  if (last) void submitQr(last)
                }}
              />
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

export function ScanHistoryPage() {
  const navigate = useNavigate()
  const { currentUser, scanHistory, events, isOnline, retryFetch } = useAppSession()
  const [search, setSearch] = useState('')
  const [eventFilter, setEventFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')
  const [dateFilter, setDateFilter] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return scanHistory.filter((item) => {
      if (eventFilter !== 'ALL' && item.eventId !== eventFilter) return false
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false
      if (dateFilter && !item.scannedAt.startsWith(dateFilter)) return false
      if (!q) return true
      return (
        item.ticketId.toLowerCase().includes(q) ||
        item.holderName.toLowerCase().includes(q) ||
        item.operatorName.toLowerCase().includes(q)
      )
    })
  }, [scanHistory, search, eventFilter, statusFilter, dateFilter])

  if (!currentUser || !canAccessModule(currentUser.role, 'scan_history')) {
    return (
      <StateBanner
        tone="error"
        title="Unauthorized Module"
        description="Scan history is restricted to Sub Admin and Gate Staff accounts."
      />
    )
  }

  const homeRoute = getRoleHomeRoute(currentUser.role)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex items-center gap-3 text-xs font-semibold text-tw-ink-muted">
            <button
              type="button"
              onClick={() => navigate('/scanner')}
              className="inline-flex items-center gap-1 hover:text-tw-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Scanner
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
          <h1 className="text-2xl font-bold tracking-tight text-tw-ink sm:text-[26px]">
            Scan History
          </h1>
          <p className="text-sm text-tw-ink-muted">
            Read-only check-in audit log recorded by the venue verification server.
          </p>
        </div>

        <Button variant="secondary" size="sm" onClick={() => void retryFetch()}>
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {!isOnline && (
        <StateBanner
          tone="offline"
          title="Device Offline"
          description="Reconnect to the network to retrieve updated check-in audit records."
        />
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-tw-ink-muted" />
          <Input
            placeholder="Search ticket, holder, operator"
            className="pl-10"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select
          value={eventFilter}
          onChange={(e) => setEventFilter(e.target.value)}
          className="h-10 rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
          aria-label="Filter scan history by event"
        >
          <option value="ALL">All events</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-xl border border-tw-border bg-white px-3 text-sm text-tw-ink"
          aria-label="Filter scan history by status"
        >
          <option value="ALL">All statuses</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="VALID">Valid</option>
          <option value="ALREADY_USED">Already Used</option>
          <option value="INVALID">Invalid</option>
        </select>
        <Input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          aria-label="Filter by date"
        />
      </div>

      {scanHistory.length === 0 ? (
        <ServiceUnavailableState
          variant="scan_history"
          onBack={() => navigate('/scanner')}
          onRetry={() => void retryFetch()}
        />
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-sm text-tw-ink-muted">
            No scan records match the active filter criteria.
          </CardContent>
        </Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-tw-border bg-tw-canvas text-tw-ink-muted uppercase">
                <tr>
                  <th className="px-4 py-3 font-semibold">Ticket #</th>
                  <th className="px-4 py-3 font-semibold">Event / Zone</th>
                  <th className="px-4 py-3 font-semibold">Operator / Gate</th>
                  <th className="px-4 py-3 font-semibold">Scan Time</th>
                  <th className="px-4 py-3 font-semibold">Result</th>
                  <th className="px-4 py-3 font-semibold text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tw-border">
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3.5 font-mono font-semibold text-tw-ink">
                      {item.ticketId}
                    </td>
                    <td className="px-4 py-3.5 text-tw-ink-muted">
                      <p className="font-semibold text-tw-ink">{item.eventName}</p>
                      <p>{item.zoneName}</p>
                    </td>
                    <td className="px-4 py-3.5 text-tw-ink-muted">
                      <p className="font-semibold text-tw-ink">{item.operatorName}</p>
                      <p>{item.gate || 'Main Gate'}</p>
                    </td>
                    <td className="px-4 py-3.5 font-mono text-[11px] text-tw-ink-muted">
                      {new Date(item.scannedAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge
                        variant={
                          item.status === 'CONFIRMED' || item.status === 'VALID'
                            ? 'published'
                            : item.status === 'ALREADY_USED'
                              ? 'draft'
                              : 'danger'
                        }
                      >
                        {item.status.replace('_', ' ')}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/tickets/${item.ticketId}`)}
                      >
                        Open Ticket
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  )
}
