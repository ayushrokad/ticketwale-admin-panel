import type { DailySalesPoint } from '@/lib/adminDashboardMetrics'
import { toUtcDateKey } from '@/lib/adminDashboardMetrics'
import type {
  DashboardMetrics,
  EventRecord,
  EventZone,
  FreeTicketAllocation,
  NotificationItem,
  OrderRecord,
  Organization,
  TeamMember,
  TicketInventoryItem,
} from '@/types/ticketwale'

/**
 * Isolated development-only demo dataset for UI/layout evaluation.
 * Never used when a live API backend (VITE_API_BASE_URL) is configured
 * or in production builds.
 */
export const IS_DEV_DEMO_ENABLED =
  import.meta.env.DEV && !((import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim())

export const DEV_DEMO_ORGANIZATION: Organization = {
  id: 'org-ticketwale-dev',
  name: 'Ticketwale Operations',
  contactPerson: 'Ayush Rokad',
  phone: '9876500001',
  termsAndConditions:
    'Entry subject to valid QR admission ticket and security check at designated stadium gates.',
  notes: 'Primary multi-city live entertainment and stadium operations group.',
  supportEmail: 'support@ticketwale.live',
  supportPhone: '+91 98765 00001',
  city: 'Vadodara',
  description: 'Primary multi-city live entertainment and stadium operations group.',
  status: 'ACTIVE',
  createdAt: '2026-10-01T09:00:00Z',
}

export const DEV_DEMO_EVENTS: EventRecord[] = [
  {
    id: 'evt-cricket-2027',
    name: 'City Champions Cricket Club',
    description:
      'Inter-city T20 championship hosted at Reliance Stadium with Couple Pavilion and General Stand zones.',
    category: 'Sports',
    status: 'PUBLISHED',
    eventStartsAt: '2027-01-15T14:00:00Z',
    eventEndsAt: '2027-01-21T22:00:00Z',
    bookingStartsAt: '2026-12-15T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    venueName: 'Reliance Cricket Stadium',
    pinCode: '390007',
    city: 'Vadodara',
    state: 'Gujarat',
    address: 'Race Course Road, Alkapuri, Vadodara',
    locationLink: 'https://www.openstreetmap.org/?mlat=22.3072&mlon=73.1812#map=15/22.3072/73.1812',
    refundPolicy: 'Non-refundable',
    zonesCount: 2,
    totalCapacity: 1500,
    ticketsSold: 1120,
    revenue: 982000,
    assignedGateStaffIds: ['mem-dev-gate-1'],
  },
  {
    id: 'evt-music-carnival',
    name: 'The Music Carnival',
    description:
      'Multi-stage live music festival featuring acoustic stages, Season Pass deck, and festival lawn passes.',
    category: 'Music',
    status: 'PUBLISHED',
    eventStartsAt: '2026-12-12T16:00:00Z',
    eventEndsAt: '2026-12-15T23:00:00Z',
    bookingStartsAt: '2026-11-17T10:00:00Z',
    bookingEndsAt: '2026-12-15T20:00:00Z',
    venueName: 'MMRDA Festival Grounds',
    pinCode: '400051',
    city: 'Mumbai',
    state: 'Maharashtra',
    address: 'Bandra Kurla Complex, Mumbai',
    locationLink: 'https://www.openstreetmap.org/?mlat=19.0652&mlon=72.8688#map=15/19.0652/72.8688',
    refundPolicy: 'Refundable',
    zonesCount: 2,
    totalCapacity: 1200,
    ticketsSold: 708,
    revenue: 500000,
    assignedGateStaffIds: ['mem-dev-gate-1', 'mem-dev-gate-2'],
  },
  {
    id: 'evt-tech-summit',
    name: 'Gujarat Tech & Founders Summit',
    description:
      'Annual product, AI, and engineering leadership summit with keynote halls and breakout sessions.',
    category: 'Conference',
    status: 'DRAFT',
    eventStartsAt: '2027-02-22T09:00:00Z',
    eventEndsAt: '2027-02-24T18:30:00Z',
    bookingStartsAt: '2027-01-05T09:00:00Z',
    bookingEndsAt: '2027-02-22T08:00:00Z',
    venueName: 'Mahatma Mandir Convention Centre',
    pinCode: '382017',
    city: 'Gandhinagar',
    state: 'Gujarat',
    address: 'Sector 13C, Gandhinagar',
    locationLink: 'https://www.openstreetmap.org/?mlat=23.2236&mlon=72.6461#map=15/23.2236/72.6461',
    refundPolicy: 'Refundable',
    zonesCount: 1,
    totalCapacity: 500,
    ticketsSold: 0,
    revenue: 0,
    assignedGateStaffIds: [],
  },
  {
    id: 'evt-craft-expo',
    name: 'Vadodara Winter Food & Craft Expo',
    description:
      'Weekend artisan craft showcase and regional street-food market. Add at least one zone before publishing.',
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
    address: 'Rajmahal Road, Vadodara',
    locationLink: 'https://www.openstreetmap.org/?mlat=22.2995&mlon=73.1965#map=15/22.2995/73.1965',
    refundPolicy: 'Non-refundable',
    zonesCount: 0,
    totalCapacity: 0,
    ticketsSold: 0,
    revenue: 0,
    assignedGateStaffIds: [],
  },
]

export const DEV_DEMO_ZONES: EventZone[] = [
  {
    id: 'zone-cricket-pavilion',
    eventId: 'evt-cricket-2027',
    name: 'Zone A - Couple Pavilion',
    description: 'Covered front-row seating with hospitality lounge access.',
    capacity: 400,
    sold: 320,
    available: 65,
    hold: 15,
    bookingStartsAt: '2026-12-15T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    categories: [
      {
        id: 'cat-cricket-couple',
        zoneId: 'zone-cricket-pavilion',
        name: 'Couple Pavilion Pass',
        ticketType: 'Couple',
        description: 'Covered front-row pavilion seating for two.',
        price: 1650,
        personsPerTicket: 2,
        totalQuantity: 400,
        soldQuantity: 320,
        holdQuantity: 15,
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-cricket-gen',
    eventId: 'evt-cricket-2027',
    name: 'General Stand',
    description: 'Open-air east stand general admission seating.',
    capacity: 1100,
    sold: 800,
    available: 280,
    hold: 20,
    bookingStartsAt: '2026-12-15T10:00:00Z',
    bookingEndsAt: '2027-01-21T16:00:00Z',
    categories: [
      {
        id: 'cat-cricket-gen',
        zoneId: 'zone-cricket-gen',
        name: 'General Admission',
        ticketType: 'Regular',
        description: 'Standard east stand admission.',
        price: 568,
        personsPerTicket: 1,
        totalQuantity: 1100,
        soldQuantity: 800,
        holdQuantity: 20,
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-music-gen',
    eventId: 'evt-music-carnival',
    name: 'Festival Lawn',
    description: 'Standing festival lawn access across main stage.',
    capacity: 900,
    sold: 558,
    available: 322,
    hold: 20,
    bookingStartsAt: '2026-11-17T10:00:00Z',
    bookingEndsAt: '2026-12-15T20:00:00Z',
    categories: [
      {
        id: 'cat-music-ga',
        zoneId: 'zone-music-gen',
        name: 'Early Bird Lawn',
        ticketType: 'Early Bird',
        description: 'Early-release single-person festival lawn entry.',
        price: 550,
        personsPerTicket: 1,
        totalQuantity: 900,
        soldQuantity: 558,
        holdQuantity: 20,
        isActive: true,
      },
    ],
  },
  {
    id: 'zone-music-season',
    eventId: 'evt-music-carnival',
    name: 'Front Deck Season Zone',
    description: 'Elevated viewing deck with multi-day season pass access.',
    capacity: 300,
    sold: 150,
    available: 140,
    hold: 10,
    bookingStartsAt: '2026-11-17T10:00:00Z',
    bookingEndsAt: '2026-12-15T20:00:00Z',
    categories: [
      {
        id: 'cat-music-season',
        zoneId: 'zone-music-season',
        name: 'Full Carnival Season Pass',
        ticketType: 'Season Pass',
        description: 'All-day festival deck pass with priority lane entry.',
        price: 1287,
        personsPerTicket: 1,
        totalQuantity: 300,
        soldQuantity: 150,
        holdQuantity: 10,
        isActive: true,
        seasonPassStartsAt: '2026-12-12T16:00:00Z',
        seasonPassEndsAt: '2026-12-15T23:00:00Z',
      },
    ],
  },
  {
    id: 'zone-tech-main',
    eventId: 'evt-tech-summit',
    name: 'Main Auditorium',
    description: 'Plenary hall seating for founders and product leaders.',
    capacity: 500,
    sold: 0,
    available: 500,
    hold: 0,
    bookingStartsAt: '2027-01-05T09:00:00Z',
    bookingEndsAt: '2027-02-22T08:00:00Z',
    categories: [
      {
        id: 'cat-tech-std',
        zoneId: 'zone-tech-main',
        name: 'Delegate Pass',
        ticketType: 'Regular',
        description: 'Full conference delegate access.',
        price: 1500,
        personsPerTicket: 1,
        totalQuantity: 500,
        soldQuantity: 0,
        holdQuantity: 0,
        isActive: true,
      },
    ],
  },
]

export const DEV_DEMO_TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'mem-dev-admin-1',
    name: 'Rohan Mehta',
    email: 'rohan.admin@ticketwale.example',
    phone: '+91 98250 11220',
    role: 'ADMIN',
    assignedEventIds: [],
    assignmentRecords: [],
    createdAt: '2026-10-12T10:15:00Z',
    createdByRole: 'ORGANIZER',
  },
  {
    id: 'mem-dev-sub-1',
    name: 'Priya Desai',
    email: 'priya.subadmin@ticketwale.example',
    phone: '+91 98250 33440',
    role: 'SUB_ADMIN',
    assignedEventIds: [],
    assignmentRecords: [],
    createdAt: '2026-10-15T11:30:00Z',
    createdByRole: 'ADMIN',
  },
  {
    id: 'mem-dev-gate-1',
    name: 'Karan Solanki',
    email: 'karan.gate@ticketwale.example',
    phone: '+91 98250 55660',
    role: 'GATE_STAFF',
    assignedEventIds: ['evt-cricket-2027', 'evt-music-carnival'],
    assignmentRecords: [
      {
        assignmentId: 'asgn-dev-101',
        eventId: 'evt-cricket-2027',
        assignedAt: '2026-10-22T09:00:00Z',
      },
      {
        assignmentId: 'asgn-dev-102',
        eventId: 'evt-music-carnival',
        assignedAt: '2026-10-25T14:30:00Z',
      },
    ],
    createdAt: '2026-10-18T14:00:00Z',
    createdByRole: 'SUB_ADMIN',
  },
  {
    id: 'mem-dev-gate-2',
    name: 'Neha Joshi',
    email: 'neha.gate@ticketwale.example',
    phone: '+91 98250 77880',
    role: 'GATE_STAFF',
    assignedEventIds: ['evt-music-carnival'],
    assignmentRecords: [
      {
        assignmentId: 'asgn-dev-103',
        eventId: 'evt-music-carnival',
        assignedAt: '2026-10-26T11:15:00Z',
      },
    ],
    createdAt: '2026-10-20T09:45:00Z',
    createdByRole: 'ADMIN',
  },
]

export const DEV_DEMO_TICKETS: TicketInventoryItem[] = [
  {
    id: 'TWT_904182',
    eventId: 'evt-cricket-2027',
    eventName: 'City Champions Cricket Club',
    zoneName: 'Zone A - Couple Pavilion',
    categoryName: 'Couple Pavilion Pass',
    orderId: 'ord-1041',
    orderNumber: 'ORD-TW-1041',
    attendeeName: 'Aarav Patel',
    attendeePhone: '+91 98*** **412',
    paymentStatus: 'PAID',
    entryStatus: 'NOT_ENTERED',
    ticketStatus: 'VALID',
    peopleAllowed: 2,
    entriesRemaining: 2,
    validUntil: '2027-01-21T22:00:00Z',
    qrPayload: 'TWT_904182|evt-cricket-2027',
    entryHistory: [],
  },
  {
    id: 'TWT_904199',
    eventId: 'evt-cricket-2027',
    eventName: 'City Champions Cricket Club',
    zoneName: 'General Stand',
    categoryName: 'General Admission',
    orderId: 'ord-1044',
    orderNumber: 'ORD-TW-1044',
    attendeeName: 'Diya Kulkarni',
    attendeePhone: '+91 97*** **108',
    paymentStatus: 'PAID',
    entryStatus: 'CHECKED_IN',
    ticketStatus: 'USED',
    peopleAllowed: 1,
    entriesRemaining: 0,
    validUntil: '2027-01-21T22:00:00Z',
    qrPayload: 'TWT_904199|evt-cricket-2027',
    entryHistory: [
      {
        id: 'eh-1',
        timestamp: '2026-11-26T16:45:00Z',
        operatorName: 'Karan Solanki',
        gate: 'East Gate 2',
        admittedCount: 1,
      },
    ],
  },
  {
    id: 'TWT_882401',
    eventId: 'evt-music-carnival',
    eventName: 'The Music Carnival',
    zoneName: 'Festival Lawn',
    categoryName: 'Early Bird Lawn',
    orderId: 'ord-1042',
    orderNumber: 'ORD-TW-1042',
    attendeeName: 'Kabir Shah',
    attendeePhone: '+91 99*** **672',
    paymentStatus: 'PAID',
    entryStatus: 'PARTIALLY_ENTERED',
    ticketStatus: 'VALID',
    peopleAllowed: 4,
    entriesRemaining: 2,
    validUntil: '2026-12-15T23:00:00Z',
    qrPayload: 'TWT_882401|evt-music-carnival',
    entryHistory: [
      {
        id: 'eh-2',
        timestamp: '2026-11-26T19:15:00Z',
        operatorName: 'Neha Joshi',
        gate: 'Main North Gate',
        admittedCount: 2,
      },
    ],
  },
  {
    id: 'TWT_882510',
    eventId: 'evt-music-carnival',
    eventName: 'The Music Carnival',
    zoneName: 'Front Deck Season Zone',
    categoryName: 'Full Carnival Season Pass',
    orderId: 'ord-1043',
    orderNumber: 'ORD-TW-1043',
    attendeeName: 'Siddharth Rao',
    attendeePhone: '+91 96*** **924',
    paymentStatus: 'REFUNDED',
    entryStatus: 'NOT_ENTERED',
    ticketStatus: 'REFUNDED',
    peopleAllowed: 1,
    entriesRemaining: 0,
    validUntil: '2026-12-15T23:00:00Z',
    entryHistory: [],
  },
]

export const DEV_DEMO_ORDERS: OrderRecord[] = [
  {
    id: 'ord-1041',
    orderNumber: 'ORD-TW-1041',
    eventId: 'evt-cricket-2027',
    eventName: 'City Champions Cricket Club',
    customerName: 'Aarav Patel',
    customerEmailMasked: 'aa***@gmail.com',
    attendeeName: 'Aarav Patel',
    attendeePhoneMasked: '+91 98*** **412',
    zoneName: 'Zone A - Couple Pavilion',
    categoryName: 'Couple Pavilion Pass',
    ticketCount: 2,
    ticketIds: ['TWT_904182'],
    subtotal: 3000,
    fees: 120,
    taxes: 180,
    discounts: 0,
    totalAmount: 3300,
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    createdAt: '2026-11-26T14:20:00Z',
    refundSupported: false,
    timeline: [
      { label: 'Order initiated by buyer', timestamp: '2026-11-26T14:19:10Z' },
      { label: 'Payment verified', timestamp: '2026-11-26T14:19:48Z' },
      { label: 'Ticket issued (TWT_904182)', timestamp: '2026-11-26T14:20:00Z' },
    ],
  },
  {
    id: 'ord-1042',
    orderNumber: 'ORD-TW-1042',
    eventId: 'evt-music-carnival',
    eventName: 'The Music Carnival',
    customerName: 'Kabir Shah',
    customerEmailMasked: 'ka***@outlook.com',
    attendeeName: 'Kabir Shah',
    attendeePhoneMasked: '+91 99*** **672',
    zoneName: 'Festival Lawn',
    categoryName: 'Early Bird Lawn',
    ticketCount: 4,
    ticketIds: ['TWT_882401'],
    subtotal: 2000,
    fees: 80,
    taxes: 120,
    discounts: 0,
    totalAmount: 2200,
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    createdAt: '2026-11-26T18:05:00Z',
    refundSupported: false,
    timeline: [
      { label: 'Order initiated by buyer', timestamp: '2026-11-26T18:04:10Z' },
      { label: 'Payment verified', timestamp: '2026-11-26T18:05:00Z' },
    ],
  },
  {
    id: 'ord-1043',
    orderNumber: 'ORD-TW-1043',
    eventId: 'evt-music-carnival',
    eventName: 'The Music Carnival',
    customerName: 'Siddharth Rao',
    customerEmailMasked: 'si***@yahoo.in',
    attendeeName: 'Siddharth Rao',
    attendeePhoneMasked: '+91 96*** **924',
    zoneName: 'Front Deck Season Zone',
    categoryName: 'Full Carnival Season Pass',
    ticketCount: 1,
    ticketIds: ['TWT_882510'],
    subtotal: 1200,
    fees: 40,
    taxes: 47,
    discounts: 0,
    totalAmount: 1287,
    paymentStatus: 'REFUNDED',
    orderStatus: 'CANCELLED',
    createdAt: '2026-11-25T11:45:00Z',
    refundSupported: false,
    timeline: [
      { label: 'Order placed', timestamp: '2026-11-25T11:45:00Z' },
      { label: 'Cancellation & refund processed', timestamp: '2026-11-25T16:12:00Z' },
    ],
  },
]

export const DEV_DEMO_ALLOCATIONS: FreeTicketAllocation[] = [
  {
    id: 'alloc-demo-1',
    eventId: 'evt-music-carnival',
    eventName: 'The Music Carnival',
    zoneId: 'zone-music-season',
    zoneName: 'Front Deck Season Zone',
    fromRole: 'ORGANIZER',
    fromName: 'Organizer',
    toRole: 'SUB_ADMIN',
    toMemberId: 'mem-dev-sub-1',
    toName: 'Priya Desai',
    quantity: 10,
    usedQuantity: 2,
    returnedQuantity: 0,
    status: 'ACTIVE',
    createdAt: '2026-11-24T12:00:00Z',
    syncStatus: 'LOCAL_ONLY',
  },
  {
    id: 'alloc-demo-2',
    eventId: 'evt-cricket-2027',
    eventName: 'City Champions Cricket Club',
    zoneId: 'zone-cricket-pavilion',
    zoneName: 'Zone A - Couple Pavilion',
    fromRole: 'ORGANIZER',
    fromName: 'Organizer',
    toRole: 'ADMIN',
    toMemberId: 'mem-dev-admin-1',
    toName: 'Rohan Mehta',
    quantity: 15,
    usedQuantity: 5,
    returnedQuantity: 0,
    status: 'ACTIVE',
    createdAt: '2026-11-22T09:30:00Z',
    syncStatus: 'LOCAL_ONLY',
  },
]

export const DEV_DEMO_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Draft event requires at least 1 zone',
    message: 'Vadodara Winter Food & Craft Expo cannot be published until a zone is configured.',
    category: 'EVENT',
    createdAt: new Date().toISOString(),
    read: false,
    actionTo: '/events/evt-craft-expo/zones',
    targetRoles: ['ORGANIZER', 'ADMIN'],
  },
  {
    id: 'notif-2',
    title: 'Gate Scanner verification server offline',
    message: 'Scanner currently operates in raw QR capture mode until venue check-in servers connect.',
    category: 'SCANNER',
    createdAt: new Date().toISOString(),
    read: false,
    actionTo: '/scanner',
    targetRoles: ['SUB_ADMIN', 'GATE_STAFF'],
  },
  {
    id: 'notif-3',
    title: 'Staff assignment updated for Music Carnival',
    message: 'Karan Solanki and Neha Joshi are linked to stadium entry gates.',
    category: 'STAFF',
    createdAt: '2026-11-25T16:40:00Z',
    read: true,
    actionTo: '/team',
    targetRoles: ['ORGANIZER', 'ADMIN', 'SUB_ADMIN'],
  },
  {
    id: 'notif-4',
    title: 'Initial development password security reminder',
    message: 'Update your default account password via Settings before production deployment.',
    category: 'SECURITY',
    createdAt: '2026-11-24T10:00:00Z',
    read: true,
    actionTo: '/settings?action=change-password',
  },
]

export const DEV_DEMO_TODAY_CHECKINS = 180

const DEMO_DAY_WEIGHTS = [
  18, 24, 31, 27, 42, 58, 49, 36, 44, 52,
  61, 47, 39, 55, 68, 74, 62, 51, 66, 79,
  84, 71, 63, 76, 89, 95, 81, 72, 92, 104,
]

const DEMO_SHORT_FMT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
})

/**
 * Generates an isolated 30-day illustrative daily sales distribution normalized to
 * current demo event totals so local preview charts stay consistent with KPI cards.
 * Never invoked when a live backend API is configured.
 */
export function buildDevDemoDailySales(
  events: EventRecord[],
  now = new Date()
): DailySalesPoint[] {
  const totalTickets = events.reduce((sum, evt) => sum + evt.ticketsSold, 0)
  const totalRevenue = events.reduce((sum, evt) => sum + evt.revenue, 0)
  if (totalTickets <= 0 && totalRevenue <= 0) return []

  const totalWeight = DEMO_DAY_WEIGHTS.reduce((s, w) => s + w, 0)
  const endDay = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  let remainingTickets = totalTickets
  let remainingRevenue = totalRevenue

  return DEMO_DAY_WEIGHTS.map((weight, index) => {
    const isLast = index === DEMO_DAY_WEIGHTS.length - 1
    const dayDate = new Date(
      Date.UTC(
        endDay.getUTCFullYear(),
        endDay.getUTCMonth(),
        endDay.getUTCDate() - (DEMO_DAY_WEIGHTS.length - 1 - index)
      )
    )
    const ticketsSold = isLast
      ? Math.max(0, remainingTickets)
      : Math.round((totalTickets * weight) / totalWeight)
    const revenue = isLast
      ? Math.max(0, remainingRevenue)
      : Math.round((totalRevenue * weight) / totalWeight)

    remainingTickets -= ticketsSold
    remainingRevenue -= revenue

    return {
      dateKey: toUtcDateKey(dayDate),
      label: DEMO_SHORT_FMT.format(dayDate),
      ticketsSold,
      revenue,
      ordersCount: Math.max(1, Math.round(ticketsSold / 2.2)),
    }
  })
}

export function computeDemoMetrics(events: EventRecord[]): DashboardMetrics {
  return {
    revenue: events.reduce((sum, evt) => sum + evt.revenue, 0),
    ticketsSold: events.reduce((sum, evt) => sum + evt.ticketsSold, 0),
    activeEvents: events.filter((evt) => evt.status === 'PUBLISHED').length,
    todaysCheckIns: DEV_DEMO_TODAY_CHECKINS,
    checkedIn: DEV_DEMO_TODAY_CHECKINS,
    totalTickets: events.reduce((sum, evt) => sum + evt.ticketsSold, 0),
    pendingCheckIns: Math.max(0, events.reduce((sum, evt) => sum + evt.ticketsSold, 0) - DEV_DEMO_TODAY_CHECKINS),
    invalidScans: 0,
  }
}
