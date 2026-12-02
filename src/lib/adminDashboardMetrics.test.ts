import test from 'node:test'
import assert from 'node:assert/strict'
import {
  aggregateSalesSeries,
  buildOperationalAlerts,
  buildRecentActivity,
  buildSalesSeriesFromOrders,
  computeAdminKpis,
  computeEventSalesBreakdown,
  filterDailySeriesByRange,
} from './adminDashboardMetrics.ts'
import type {
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  OrderRecord,
  ScanHistoryRecord,
  TeamMember,
  TicketInventoryItem,
} from '../types/ticketwale.ts'

const NOW = new Date('2026-12-02T10:00:00Z')

const SAMPLE_EVENTS: EventRecord[] = [
  {
    id: 'evt-1',
    name: 'City Champions Cricket Club',
    description: 'Cricket match',
    category: 'Sports',
    status: 'PUBLISHED',
    eventStartsAt: '2027-01-15T14:00:00Z',
    eventEndsAt: '2027-01-21T22:00:00Z',
    bookingStartsAt: '2026-11-01T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    venueName: 'Reliance Stadium',
    pinCode: '390007',
    city: 'Vadodara',
    state: 'Gujarat',
    address: 'Race Course Road',
    locationLink: 'https://maps.example.com',
    refundPolicy: 'Non-refundable',
    zonesCount: 2,
    totalCapacity: 1500,
    ticketsSold: 1120,
    revenue: 982000,
    assignedGateStaffIds: ['staff-1'],
  },
  {
    id: 'evt-2',
    name: 'Craft Expo',
    description: 'Draft without zones',
    category: 'Festival',
    status: 'DRAFT',
    eventStartsAt: '2027-02-05T11:00:00Z',
    eventEndsAt: '2027-02-08T22:00:00Z',
    bookingStartsAt: '2027-01-10T10:00:00Z',
    bookingEndsAt: '2027-02-08T20:00:00Z',
    venueName: 'Navlakhi Ground',
    pinCode: '390001',
    city: 'Vadodara',
    state: 'Gujarat',
    address: 'Rajmahal Road',
    locationLink: 'https://maps.example.com',
    refundPolicy: 'Non-refundable',
    zonesCount: 0,
    totalCapacity: 0,
    ticketsSold: 0,
    revenue: 0,
    assignedGateStaffIds: [],
  },
]

const SAMPLE_ZONES: EventZone[] = [
  {
    id: 'z-1',
    eventId: 'evt-1',
    name: 'Couple Pavilion',
    description: 'Front seating',
    capacity: 400,
    sold: 320,
    available: 65, // 16.25% remaining -> triggers low inventory alert (<= 20%)
    hold: 15,
    bookingStartsAt: '2026-11-01T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    categories: [],
  },
  {
    id: 'z-2',
    eventId: 'evt-1',
    name: 'General Stand',
    description: 'East stand',
    capacity: 1100,
    sold: 800,
    available: 300,
    hold: 0,
    bookingStartsAt: '2026-11-01T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    categories: [],
  },
]

const SAMPLE_ORDERS: OrderRecord[] = [
  {
    id: 'ord-1',
    orderNumber: 'ORD-101',
    eventId: 'evt-1',
    eventName: 'City Champions Cricket Club',
    customerName: 'Aarav',
    customerEmailMasked: 'aa***@gmail.com',
    zoneName: 'Couple Pavilion',
    categoryName: 'Couple Pass',
    ticketCount: 4,
    totalAmount: 6600,
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    createdAt: '2026-11-28T10:00:00Z',
  },
  {
    id: 'ord-2',
    orderNumber: 'ORD-102',
    eventId: 'evt-1',
    eventName: 'City Champions Cricket Club',
    customerName: 'Diya',
    customerEmailMasked: 'di***@gmail.com',
    zoneName: 'General Stand',
    categoryName: 'General',
    ticketCount: 2,
    totalAmount: 1136,
    paymentStatus: 'PENDING',
    orderStatus: 'PENDING',
    createdAt: '2026-12-01T14:00:00Z',
  },
  {
    id: 'ord-3',
    orderNumber: 'ORD-103',
    eventId: 'evt-1',
    eventName: 'City Champions Cricket Club',
    customerName: 'Rohan',
    customerEmailMasked: 'ro***@gmail.com',
    zoneName: 'General Stand',
    categoryName: 'General',
    ticketCount: 3,
    totalAmount: 1704,
    paymentStatus: 'REFUNDED',
    orderStatus: 'CANCELLED',
    createdAt: '2026-11-10T09:00:00Z',
  },
]

test('buildSalesSeriesFromOrders excludes refunded/cancelled and supports daily/weekly/monthly aggregation', () => {
  const daily30 = buildSalesSeriesFromOrders(SAMPLE_ORDERS, '30d', NOW)
  assert.equal(daily30.length, 30)

  const totalTickets30 = daily30.reduce((s, d) => s + d.ticketsSold, 0)
  const totalRevenue30 = daily30.reduce((s, d) => s + d.revenue, 0)
  // Excludes ord-3 (refunded/cancelled on Nov 10)
  assert.equal(totalTickets30, 6)
  assert.equal(totalRevenue30, 7736)

  const daily7 = filterDailySeriesByRange(daily30, '7d', NOW)
  assert.equal(daily7.length, 7)

  const weekly = aggregateSalesSeries(daily30, 'weekly')
  assert.ok(weekly.length >= 4 && weekly.length <= 6)
  assert.equal(
    weekly.reduce((s, w) => s + w.ticketsSold, 0),
    6
  )

  const monthly = aggregateSalesSeries(daily30, 'monthly')
  assert.equal(monthly.length, 2) // Nov 2026 and Dec 2026
  assert.equal(monthly[0].ticketsSold, 4)
  assert.equal(monthly[1].ticketsSold, 2)
})

test('computeAdminKpis falls back honestly to aggregate event totals when time-series orders are absent', () => {
  const tickets: TicketInventoryItem[] = []
  const allocations: FreeTicketAllocation[] = []
  const teamMembers: TeamMember[] = [
    {
      id: 'staff-1',
      name: 'Karan',
      email: 'k@example.com',
      phone: '9876543210',
      role: 'GATE_STAFF',
      assignedEventIds: ['evt-1'],
      createdAt: '2026-10-01T00:00:00Z',
      createdByRole: 'ADMIN',
    },
  ]
  const scanHistory: ScanHistoryRecord[] = [
    {
      id: 's-1',
      ticketId: 'T1',
      eventName: 'City Champions Cricket Club',
      zoneName: 'General Stand',
      holderName: 'Attendee',
      admittedCount: 1,
      operatorName: 'Karan',
      status: 'VALID',
      scannedAt: '2026-12-01T12:00:00Z',
    },
  ]

  const summary = computeAdminKpis({
    events: SAMPLE_EVENTS,
    zones: SAMPLE_ZONES,
    orders: [],
    tickets,
    allocations,
    teamMembers,
    scanHistory,
    dailySeries: [],
    range: '30d',
    now: NOW,
  })

  assert.equal(summary.isRangeScoped, false)
  assert.equal(summary.grossRevenue, 982000)
  assert.equal(summary.ticketsSold, 1120)
  assert.equal(summary.checkedInCount, 1)
  assert.equal(summary.validIssuedTickets, 1120)
  assert.equal(Number(summary.checkInRatePct.toFixed(2)), 0.09)
  assert.equal(summary.publishedEventsCount, 1)
  assert.equal(summary.remainingSeats, 365)
  assert.equal(summary.assignedGateStaffCount, 1)
})

test('buildOperationalAlerts detects upcoming events, low zone inventory, pending orders, and draft zone gaps', () => {
  const alerts = buildOperationalAlerts({
    events: SAMPLE_EVENTS,
    zones: SAMPLE_ZONES,
    orders: SAMPLE_ORDERS,
    now: NOW,
  })

  const byId = Object.fromEntries(alerts.map((a) => [a.id, a]))
  assert.equal(byId['upcoming-events'].valueText, '1')
  assert.equal(byId['low-inventory'].valueText, 'Review')
  assert.equal(byId['low-inventory'].tone, 'warning')
  assert.equal(byId['pending-orders'].valueText, 'View')
  assert.equal(byId['draft-missing-zones'].valueText, 'Setup')
})

test('computeEventSalesBreakdown and buildRecentActivity order items consistently', () => {
  const breakdown = computeEventSalesBreakdown(SAMPLE_EVENTS, SAMPLE_ZONES, NOW)
  assert.equal(breakdown[0].id, 'evt-1')
  assert.equal(breakdown[0].totalCapacity, 1500)
  assert.equal(Math.round(breakdown[0].sellThroughPct), 75)
  assert.equal(breakdown[1].id, 'evt-2')

  const activity = buildRecentActivity({
    orders: SAMPLE_ORDERS,
    tickets: [],
    allocations: [],
    scanHistory: [],
  })
  assert.equal(activity.length, 3)
  assert.equal(activity[0].id, 'act-ord-ord-2') // Most recent (2026-12-01)
  assert.equal(activity[2].kind, 'refund') // Oldest (2026-11-10)
})
