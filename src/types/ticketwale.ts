export type UserRole = 'ORGANIZER' | 'ADMIN' | 'SUB_ADMIN' | 'GATE_STAFF'

export type AppModule =
  | 'dashboard'
  | 'organization_setup'
  | 'create_event'
  | 'events'
  | 'zones'
  | 'tickets'
  | 'orders'
  | 'analytics'
  | 'team'
  | 'assign_gate_staff'
  | 'free_tickets'
  | 'scanner'
  | 'scan_history'
  | 'notifications'
  | 'settings'

export interface UserProfile {
  id: string
  username?: string
  name: string
  email: string
  phone: string
  role: UserRole
  organizationId: string
  organizationName: string
  mustChangePassword?: boolean
}

export interface Organization {
  id: string
  name: string
  logoUrl?: string
  supportEmail: string
  supportPhone?: string
  city?: string
  description?: string
  createdAt: string
}

export type EventStatus = 'DRAFT' | 'PUBLISHED'

export interface TicketCategory {
  id: string
  zoneId: string
  name: string
  ticketType: 'Regular' | 'VIP' | 'Early Bird' | 'Group'
  description: string
  price: number
  personsPerTicket: number
  totalQuantity: number
  soldQuantity: number
  holdQuantity: number
  isActive: boolean
}

export interface EventZone {
  id: string
  eventId: string
  name: string
  description: string
  imageUrl?: string
  capacity: number
  sold: number
  available: number
  hold: number
  bookingStartsAt: string
  bookingEndsAt: string
  categories: TicketCategory[]
}

export interface EventRecord {
  id: string
  name: string
  description: string
  category: string
  status: EventStatus
  eventStartsAt: string
  eventEndsAt: string
  bookingStartsAt: string
  bookingEndsAt: string
  venueName: string
  pinCode: string
  city: string
  state: string
  address: string
  locationLink: string
  refundPolicy: 'Refundable' | 'Non-refundable'
  mainImageUrl?: string
  galleryImageUrl?: string
  zonesCount: number
  totalCapacity: number
  ticketsSold: number
  revenue: number
  assignedGateStaffIds: string[]
}

export interface TeamMember {
  id: string
  name: string
  email: string
  phone: string
  role: Exclude<UserRole, 'ORGANIZER'>
  assignedEventIds: string[]
  createdAt: string
  createdByRole: UserRole
}

export interface DashboardMetrics {
  // Organizer & Admin metrics
  revenue: number
  ticketsSold: number
  activeEvents: number
  todaysCheckIns: number
  // Sub Admin & Gate Staff metrics
  checkedIn: number
  totalTickets: number
  pendingCheckIns: number
  invalidScans: number
}

export interface TicketInventoryItem {
  id: string
  eventId: string
  eventName: string
  zoneName: string
  categoryName: string
  attendeeName: string
  attendeePhone: string
  paymentStatus: 'PAID' | 'FREE_ALLOCATION' | 'PENDING'
  entryStatus: 'NOT_ENTERED' | 'PARTIALLY_ENTERED' | 'CHECKED_IN'
  peopleAllowed: number
  entriesRemaining: number
  validUntil: string
}

export interface OrderRecord {
  id: string
  orderNumber: string
  eventId: string
  eventName: string
  customerName: string
  customerEmailMasked: string
  zoneName: string
  categoryName: string
  ticketCount: number
  totalAmount: number
  paymentStatus: 'PAID' | 'PENDING' | 'REFUNDED' | 'FAILED'
  orderStatus: 'CONFIRMED' | 'PENDING' | 'CANCELLED'
  createdAt: string
}

export interface FreeTicketAllocation {
  id: string
  eventId: string
  eventName: string
  zoneId?: string
  zoneName?: string
  fromRole: UserRole
  fromName: string
  toRole: Exclude<UserRole, 'ORGANIZER' | 'GATE_STAFF'>
  toMemberId: string
  toName: string
  quantity: number
  usedQuantity: number
  returnedQuantity: number
  status: 'ACTIVE' | 'RETURNED' | 'REVERTED'
  createdAt: string
  syncStatus: 'LOCAL_ONLY' | 'SYNCED'
}

export interface NotificationItem {
  id: string
  title: string
  message: string
  category: 'EVENT' | 'TEAM' | 'TICKETS' | 'SYSTEM'
  createdAt: string
  read: boolean
  actionTo?: string
  targetRoles?: UserRole[]
}

export interface VerifiedTicketPayload {
  ticketId: string
  eventId: string
  eventName: string
  zoneName: string
  categoryName: string
  holderName: string
  holderPhoneMasked: string
  peopleAllowed: number
  entriesRemaining: number
  validUntil: string
  status: 'VALID' | 'INVALID' | 'ALREADY_USED' | 'WRONG_EVENT' | 'EXPIRED' | 'CANCELLED'
  message?: string
}

export interface ScanHistoryRecord {
  id: string
  ticketId: string
  eventName: string
  zoneName: string
  holderName: string
  admittedCount: number
  operatorName: string
  status: 'CONFIRMED' | 'REJECTED'
  scannedAt: string
}

export interface AnalyticsOverview {
  totalEvents: number
  totalZones: number
  events: Array<{
    eventId: string
    eventName: string
    zonesCount: number
    sold: number
    available: number
    hold: number
  }>
}

export type DataSourceMode = 'preview' | 'live'

export interface ApiPendingResult {
  status: 'PENDING_BACKEND_API'
  feature: string
  message: string
  rawPayload?: string
}
