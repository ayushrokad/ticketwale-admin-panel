import type {
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  OrderRecord,
  ScanHistoryRecord,
  TeamMember,
  TicketInventoryItem,
} from '../types/ticketwale.ts'

export type DateRangeKey = '7d' | '30d' | '90d' | 'all'
export type AggregationGrain = 'daily' | 'weekly' | 'monthly'

export interface DailySalesPoint {
  dateKey: string // YYYY-MM-DD (UTC calendar day)
  label: string
  ticketsSold: number
  revenue: number
  ordersCount: number
}

export interface AggregatedSalesPoint {
  key: string
  label: string
  rangeLabel: string
  ticketsSold: number
  revenue: number
  ordersCount: number
}

export interface AdminKpiSummary {
  grossRevenue: number
  ticketsSold: number
  checkedInCount: number
  validIssuedTickets: number
  checkInRatePct: number
  publishedEventsCount: number
  totalEventsCount: number
  totalCapacity: number
  remainingSeats: number
  paidOrdersCount: number
  pendingOrdersCount: number
  refundedOrdersCount: number
  refundedAmount: number
  assignedGateStaffCount: number
  activeFreeTicketsCount: number
  isRangeScoped: boolean
}

export interface EventSalesBreakdownItem {
  id: string
  name: string
  status: EventRecord['status']
  city: string
  zonesCount: number
  ticketsSold: number
  totalCapacity: number
  availableSeats: number
  revenue: number
  sellThroughPct: number
  assignedStaffCount: number
  bookingStarted: boolean
  hasNegativeAvailability: boolean
}

export interface OperationalAlertItem {
  id: string
  label: string
  detail: string
  valueText: string
  tone: 'neutral' | 'warning' | 'danger' | 'info'
  actionTo: string
}

export interface RecentActivityEntry {
  id: string
  kind: 'order' | 'issuance' | 'checkin' | 'refund' | 'allocation'
  title: string
  description: string
  timestamp: string
  actionTo: string
}

const SHORT_DATE_FMT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

const MONTH_FMT = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

export function toUtcDateKey(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getRangeDays(range: DateRangeKey): number | null {
  switch (range) {
    case '7d':
      return 7
    case '30d':
      return 30
    case '90d':
      return 90
    case 'all':
      return null
  }
}

export function getDateRangeLabel(range: DateRangeKey): string {
  switch (range) {
    case '7d':
      return 'Last 7 days'
    case '30d':
      return 'Last 30 days'
    case '90d':
      return 'Last 90 days'
    case 'all':
      return 'All time'
  }
}

function addUtcDays(base: Date, deltaDays: number): Date {
  return new Date(
    Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + deltaDays)
  )
}

function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number)
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1))
}

function isConfirmedPaidOrder(order: OrderRecord): boolean {
  return (
    order.paymentStatus !== 'FAILED' &&
    order.paymentStatus !== 'REFUNDED' &&
    order.orderStatus !== 'CANCELLED'
  )
}

/**
 * Aggregates confirmed/paid orders into continuous daily buckets within the selected date range.
 */
export function buildSalesSeriesFromOrders(
  orders: OrderRecord[],
  range: DateRangeKey,
  now = new Date()
): DailySalesPoint[] {
  const validOrders = orders.filter(isConfirmedPaidOrder)
  if (validOrders.length === 0) return []

  const endDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const daysCount = getRangeDays(range)

  let startDay: Date
  if (daysCount !== null) {
    startDay = addUtcDays(endDay, -(daysCount - 1))
  } else {
    const earliestTime = Math.min(
      ...validOrders.map((o) => {
        const t = new Date(o.createdAt).getTime()
        return Number.isFinite(t) ? t : endDay.getTime()
      })
    )
    const earliest = new Date(earliestTime)
    startDay = new Date(
      Date.UTC(earliest.getUTCFullYear(), earliest.getUTCMonth(), earliest.getUTCDate())
    )
  }

  const bucketMap = new Map<string, { ticketsSold: number; revenue: number; ordersCount: number }>()
  for (let cursor = new Date(startDay); cursor <= endDay; cursor = addUtcDays(cursor, 1)) {
    bucketMap.set(toUtcDateKey(cursor), { ticketsSold: 0, revenue: 0, ordersCount: 0 })
  }

  for (const order of validOrders) {
    const parsed = new Date(order.createdAt)
    if (Number.isNaN(parsed.getTime())) continue
    const key = toUtcDateKey(parsed)
    const bucket = bucketMap.get(key)
    if (!bucket) continue
    bucket.ticketsSold += Math.max(0, order.ticketCount)
    bucket.revenue += Math.max(0, order.totalAmount)
    bucket.ordersCount += 1
  }

  // If filtering by range yielded 0 matching orders across the window, still verify if any orders fell in window
  const hasAnyInWindow = Array.from(bucketMap.values()).some(
    (b) => b.ordersCount > 0 || b.ticketsSold > 0
  )
  if (!hasAnyInWindow) return []

  return Array.from(bucketMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([dateKey, vals]) => ({
      dateKey,
      label: SHORT_DATE_FMT.format(parseDateKey(dateKey)),
      ticketsSold: vals.ticketsSold,
      revenue: vals.revenue,
      ordersCount: vals.ordersCount,
    }))
}

/**
 * Filters a precomputed daily series (e.g. dev demo sales distribution) by the selected date range.
 */
export function filterDailySeriesByRange(
  series: DailySalesPoint[],
  range: DateRangeKey,
  now = new Date()
): DailySalesPoint[] {
  if (series.length === 0) return []
  const daysCount = getRangeDays(range)
  const sorted = [...series].sort((a, b) => a.dateKey.localeCompare(b.dateKey))
  if (daysCount === null) return sorted

  const endDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
  const startDay = addUtcDays(endDay, -(daysCount - 1))
  const startKey = toUtcDateKey(startDay)
  const endKey = toUtcDateKey(endDay)

  return sorted.filter((pt) => pt.dateKey >= startKey && pt.dateKey <= endKey)
}

/**
 * Aggregates daily points into daily, weekly (7-day chunks aligned to start of week), or monthly buckets.
 */
export function aggregateSalesSeries(
  dailyPoints: DailySalesPoint[],
  grain: AggregationGrain
): AggregatedSalesPoint[] {
  if (dailyPoints.length === 0) return []

  if (grain === 'daily') {
    return dailyPoints.map((pt) => ({
      key: pt.dateKey,
      label: pt.label,
      rangeLabel: pt.label,
      ticketsSold: pt.ticketsSold,
      revenue: pt.revenue,
      ordersCount: pt.ordersCount,
    }))
  }

  if (grain === 'monthly') {
    const map = new Map<string, AggregatedSalesPoint>()
    for (const pt of dailyPoints) {
      const monthKey = pt.dateKey.slice(0, 7)
      const existing = map.get(monthKey)
      const monthLabel = MONTH_FMT.format(parseDateKey(`${monthKey}-01`))
      if (existing) {
        existing.ticketsSold += pt.ticketsSold
        existing.revenue += pt.revenue
        existing.ordersCount += pt.ordersCount
      } else {
        map.set(monthKey, {
          key: monthKey,
          label: monthLabel,
          rangeLabel: monthLabel,
          ticketsSold: pt.ticketsSold,
          revenue: pt.revenue,
          ordersCount: pt.ordersCount,
        })
      }
    }
    return Array.from(map.values())
  }

  // Weekly grouping (buckets of 7 days starting from Monday UTC of each week)
  const weekMap = new Map<
    string,
    { startLabel: string; endLabel: string; ticketsSold: number; revenue: number; ordersCount: number }
  >()

  for (const pt of dailyPoints) {
    const dt = parseDateKey(pt.dateKey)
    const dayOfWeek = (dt.getUTCDay() + 6) % 7 // Monday = 0
    const monday = addUtcDays(dt, -dayOfWeek)
    const weekKey = toUtcDateKey(monday)
    const existing = weekMap.get(weekKey)
    if (existing) {
      existing.endLabel = pt.label
      existing.ticketsSold += pt.ticketsSold
      existing.revenue += pt.revenue
      existing.ordersCount += pt.ordersCount
    } else {
      weekMap.set(weekKey, {
        startLabel: pt.label,
        endLabel: pt.label,
        ticketsSold: pt.ticketsSold,
        revenue: pt.revenue,
        ordersCount: pt.ordersCount,
      })
    }
  }

  return Array.from(weekMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, w]) => ({
      key,
      label: w.startLabel,
      rangeLabel: w.startLabel === w.endLabel ? w.startLabel : `${w.startLabel} – ${w.endLabel}`,
      ticketsSold: w.ticketsSold,
      revenue: w.revenue,
      ordersCount: w.ordersCount,
    }))
}

export function computeAdminKpis(input: {
  events: EventRecord[]
  zones: EventZone[]
  orders: OrderRecord[]
  tickets: TicketInventoryItem[]
  allocations: FreeTicketAllocation[]
  teamMembers: TeamMember[]
  scanHistory: ScanHistoryRecord[]
  dailySeries: DailySalesPoint[]
  range: DateRangeKey
  fallbackCheckIns?: number
  now?: Date
}): AdminKpiSummary {
  const {
    events,
    zones,
    orders,
    tickets,
    allocations,
    teamMembers,
    scanHistory,
    dailySeries,
    range,
    fallbackCheckIns = 0,
    now = new Date(),
  } = input

  const hasTimeSeries = dailySeries.length > 0
  const eventGrossRevenue = events.reduce((sum, e) => sum + e.revenue, 0)
  const eventTicketsSold = events.reduce((sum, e) => sum + e.ticketsSold, 0)

  const seriesRevenue = dailySeries.reduce((sum, d) => sum + d.revenue, 0)
  const seriesTickets = dailySeries.reduce((sum, d) => sum + d.ticketsSold, 0)

  const grossRevenue = hasTimeSeries ? seriesRevenue : eventGrossRevenue
  const ticketsSold = hasTimeSeries ? seriesTickets : eventTicketsSold

  // Valid issued tickets exclude cancelled or refunded passes
  const validTicketRecords = tickets.filter(
    (t) =>
      t.paymentStatus !== 'REFUNDED' &&
      t.ticketStatus !== 'CANCELLED' &&
      t.ticketStatus !== 'REFUNDED'
  ).length
  const validIssuedTickets = eventTicketsSold > 0 ? eventTicketsSold : validTicketRecords

  const confirmedScanCount = scanHistory.filter(
    (s) => s.status === 'CONFIRMED' || s.status === 'VALID'
  ).length
  const checkedInCount =
    confirmedScanCount > 0 ? confirmedScanCount : fallbackCheckIns
  const checkInRatePct =
    validIssuedTickets > 0
      ? Math.min(100, (checkedInCount / validIssuedTickets) * 100)
      : 0

  const publishedEvents = events.filter((e) => e.status === 'PUBLISHED')
  const totalCapacity = publishedEvents.reduce((sum, e) => sum + e.totalCapacity, 0)
  const publishedZoneAvailable = zones
    .filter((z) => publishedEvents.some((e) => e.id === z.eventId))
    .reduce((sum, z) => sum + z.available, 0)
  const remainingSeats =
    zones.length > 0
      ? publishedZoneAvailable
      : Math.max(0, totalCapacity - publishedEvents.reduce((sum, e) => sum + e.ticketsSold, 0))

  // Order counts filtered by date range when range != 'all'
  const daysCount = getRangeDays(range)
  const cutoffMs =
    daysCount !== null
      ? addUtcDays(
          new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())),
          -(daysCount - 1)
        ).getTime()
      : null

  const scopedOrders =
    cutoffMs === null
      ? orders
      : orders.filter((o) => {
          const ts = new Date(o.createdAt).getTime()
          return Number.isFinite(ts) && ts >= cutoffMs
        })

  const paidOrdersCount = scopedOrders.filter(
    (o) => o.paymentStatus === 'PAID' && o.orderStatus !== 'CANCELLED'
  ).length
  const pendingOrdersCount = orders.filter(
    (o) => o.orderStatus === 'PENDING' || o.paymentStatus === 'PENDING'
  ).length
  const refundedOrders = scopedOrders.filter(
    (o) => o.paymentStatus === 'REFUNDED' || o.orderStatus === 'CANCELLED'
  )

  const assignedStaffIds = new Set<string>()
  for (const evt of events) {
    for (const id of evt.assignedGateStaffIds) assignedStaffIds.add(id)
  }
  for (const m of teamMembers) {
    if (m.role === 'GATE_STAFF' && m.assignedEventIds.length > 0) {
      assignedStaffIds.add(m.id)
    }
  }

  const activeFreeTicketsCount = allocations
    .filter((a) => a.status === 'ACTIVE')
    .reduce((sum, a) => sum + Math.max(0, a.quantity - a.returnedQuantity), 0)

  return {
    grossRevenue,
    ticketsSold,
    checkedInCount,
    validIssuedTickets,
    checkInRatePct,
    publishedEventsCount: publishedEvents.length,
    totalEventsCount: events.length,
    totalCapacity,
    remainingSeats,
    paidOrdersCount,
    pendingOrdersCount,
    refundedOrdersCount: refundedOrders.length,
    refundedAmount: refundedOrders.reduce((sum, o) => sum + o.totalAmount, 0),
    assignedGateStaffCount: assignedStaffIds.size,
    activeFreeTicketsCount,
    isRangeScoped: hasTimeSeries,
  }
}

export function computeEventSalesBreakdown(
  events: EventRecord[],
  zones: EventZone[],
  now = new Date()
): EventSalesBreakdownItem[] {
  return [...events]
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'PUBLISHED' ? -1 : 1
      return b.ticketsSold - a.ticketsSold
    })
    .map((evt) => {
      const evtZones = zones.filter((z) => z.eventId === evt.id)
      const zoneCapacity = evtZones.reduce((sum, z) => sum + z.capacity, 0)
      const totalCapacity = evt.totalCapacity > 0 ? evt.totalCapacity : zoneCapacity
      const zoneAvailable = evtZones.reduce((sum, z) => sum + z.available, 0)
      const availableSeats =
        evtZones.length > 0 ? zoneAvailable : Math.max(0, totalCapacity - evt.ticketsSold)
      const sellThroughPct =
        totalCapacity > 0 ? Math.min(100, (evt.ticketsSold / totalCapacity) * 100) : 0

      return {
        id: evt.id,
        name: evt.name,
        status: evt.status,
        city: evt.city,
        zonesCount: evt.zonesCount || evtZones.length,
        ticketsSold: evt.ticketsSold,
        totalCapacity,
        availableSeats,
        revenue: evt.revenue,
        sellThroughPct,
        assignedStaffCount: evt.assignedGateStaffIds.length,
        bookingStarted: now.getTime() >= new Date(evt.bookingStartsAt).getTime(),
        hasNegativeAvailability: evtZones.some((z) => z.available < 0),
      }
    })
}

export function buildOperationalAlerts(input: {
  events: EventRecord[]
  zones: EventZone[]
  orders: OrderRecord[]
  now?: Date
}): OperationalAlertItem[] {
  const { events, zones, orders, now = new Date() } = input
  const alerts: OperationalAlertItem[] = []

  const upcomingEvents = events.filter(
    (e) => e.status === 'PUBLISHED' && new Date(e.eventEndsAt).getTime() >= now.getTime()
  )
  alerts.push({
    id: 'upcoming-events',
    label: 'Upcoming events',
    detail:
      upcomingEvents.length > 0
        ? `${upcomingEvents.length} published event${upcomingEvents.length === 1 ? '' : 's'} scheduled`
        : 'No published events scheduled',
    valueText: String(upcomingEvents.length),
    tone: 'neutral',
    actionTo: '/events',
  })

  const publishedEventIds = new Set(events.filter((e) => e.status === 'PUBLISHED').map((e) => e.id))
  const lowInventoryZones = zones.filter(
    (z) =>
      publishedEventIds.has(z.eventId) &&
      z.capacity > 0 &&
      (z.available <= 0 || z.available / z.capacity <= 0.2)
  )
  const negativeZones = zones.filter((z) => z.available < 0)

  if (negativeZones.length > 0) {
    alerts.push({
      id: 'negative-inventory',
      label: 'Inventory anomaly',
      detail: `${negativeZones.length} zone${negativeZones.length === 1 ? '' : 's'} with negative availability`,
      valueText: 'Review',
      tone: 'danger',
      actionTo: `/events/${negativeZones[0].eventId}/zones`,
    })
  } else {
    alerts.push({
      id: 'low-inventory',
      label: 'Low ticket inventory',
      detail:
        lowInventoryZones.length > 0
          ? `${lowInventoryZones[0].name} (${lowInventoryZones[0].available} left)`
          : 'All active zones above 20% capacity',
      valueText: lowInventoryZones.length > 0 ? 'Review' : 'Healthy',
      tone: lowInventoryZones.length > 0 ? 'warning' : 'neutral',
      actionTo:
        lowInventoryZones.length > 0 ? `/events/${lowInventoryZones[0].eventId}/zones` : '/events',
    })
  }

  const pendingOrders = orders.filter(
    (o) => o.orderStatus === 'PENDING' || o.paymentStatus === 'PENDING'
  )
  alerts.push({
    id: 'pending-orders',
    label: 'Pending orders',
    detail:
      pendingOrders.length > 0
        ? `${pendingOrders.length} awaiting payment verification`
        : 'No pending orders requiring action',
    valueText: pendingOrders.length > 0 ? 'View' : '0',
    tone: pendingOrders.length > 0 ? 'warning' : 'neutral',
    actionTo: '/orders',
  })

  const draftWithoutZones = events.filter((e) => e.status === 'DRAFT' && e.zonesCount === 0)
  if (draftWithoutZones.length > 0) {
    alerts.push({
      id: 'draft-missing-zones',
      label: 'Draft setup warning',
      detail: `${draftWithoutZones[0].name} requires >= 1 zone`,
      valueText: 'Setup',
      tone: 'info',
      actionTo: `/events/${draftWithoutZones[0].id}/zones`,
    })
  }

  return alerts
}

export function buildRecentActivity(input: {
  orders: OrderRecord[]
  tickets: TicketInventoryItem[]
  allocations: FreeTicketAllocation[]
  scanHistory: ScanHistoryRecord[]
}): RecentActivityEntry[] {
  const { orders, tickets, allocations, scanHistory } = input
  const entries: RecentActivityEntry[] = []

  for (const ord of orders) {
    if (ord.paymentStatus === 'REFUNDED' || ord.orderStatus === 'CANCELLED') {
      entries.push({
        id: `act-ord-ref-${ord.id}`,
        kind: 'refund',
        title: `Refund processed · ${ord.orderNumber}`,
        description: `${ord.eventName} · ${ord.ticketCount} ticket${ord.ticketCount === 1 ? '' : 's'}`,
        timestamp: ord.createdAt,
        actionTo: `/orders/${ord.id}`,
      })
    } else {
      entries.push({
        id: `act-ord-${ord.id}`,
        kind: 'order',
        title:
          ord.orderStatus === 'PENDING'
            ? `Pending order · ${ord.orderNumber}`
            : `New order received · ${ord.orderNumber}`,
        description: `${ord.ticketCount} ticket${ord.ticketCount === 1 ? '' : 's'} · ${ord.eventName}`,
        timestamp: ord.createdAt,
        actionTo: `/orders/${ord.id}`,
      })
    }
  }

  for (const scan of scanHistory) {
    entries.push({
      id: `act-scan-${scan.id}`,
      kind: 'checkin',
      title: `Gate check-in recorded · ${scan.ticketId}`,
      description: `${scan.admittedCount} admitted at ${scan.gate || scan.zoneName}`,
      timestamp: scan.scannedAt,
      actionTo: `/tickets/${scan.ticketId}`,
    })
  }

  if (scanHistory.length === 0) {
    for (const tkt of tickets) {
      if (!tkt.entryHistory || tkt.entryHistory.length === 0) continue
      const latest = tkt.entryHistory[tkt.entryHistory.length - 1]
      entries.push({
        id: `act-eh-${tkt.id}-${latest.id}`,
        kind: 'checkin',
        title: `Gate check-in recorded · ${tkt.id}`,
        description: `${latest.admittedCount} admitted at ${latest.gate}`,
        timestamp: latest.timestamp,
        actionTo: `/tickets/${tkt.id}`,
      })
    }
  }

  for (const alloc of allocations) {
    entries.push({
      id: `act-alloc-${alloc.id}`,
      kind: 'allocation',
      title:
        alloc.status === 'RETURNED'
          ? `Complimentary passes returned`
          : `${alloc.quantity} free tickets allocated`,
      description: `${alloc.toName} · ${alloc.eventName}`,
      timestamp: alloc.createdAt,
      actionTo: '/free-tickets',
    })
  }

  return entries
    .filter((e) => !Number.isNaN(new Date(e.timestamp).getTime()))
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 5)
}
