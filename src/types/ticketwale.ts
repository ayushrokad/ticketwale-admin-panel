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
  | 'profile'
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
  assignedGateName?: string
  mustChangePassword?: boolean
}

export interface Organization {
  id: string
  name: string
  contactPerson?: string
  phone?: string
  termsAndConditions?: string
  notes?: string
  logoUrl?: string
  supportEmail: string
  supportPhone?: string
  city?: string
  description?: string
  status?: 'ACTIVE' | 'PENDING'
  createdAt: string
}

export type EventStatus = 'DRAFT' | 'PUBLISHED'

export type TicketTypeOption = 'Regular' | 'Couple' | 'Early Bird' | 'Season Pass'

export interface TicketCategory {
  id: string
  zoneId: string
  name: string
  ticketType: TicketTypeOption
  description: string
  price: number
  personsPerTicket: number
  totalQuantity: number
  soldQuantity: number
  holdQuantity: number
  isActive: boolean
  seasonPassStartsAt?: string
  seasonPassEndsAt?: string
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

export interface StaffAssignmentRecord {
  assignmentId: string
  eventId: string
  assignedAt: string
}

export interface TeamMember {
  id: string
  name: string
  email: string
  phone: string
  role: Exclude<UserRole, 'ORGANIZER'>
  assignedEventIds: string[]
  assignmentRecords?: StaffAssignmentRecord[]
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

export type TicketLifecycleStatus =
  | 'VALID'
  | 'USED'
  | 'INVALID'
  | 'CANCELLED'
  | 'REFUNDED'
  | 'NOT_FOUND'

export interface TicketEntryHistoryItem {
  id: string
  timestamp: string
  operatorName: string
  gate: string
  admittedCount: number
}

export interface TicketInventoryItem {
  id: string
  eventId: string
  eventName: string
  eventImageUrl?: string
  zoneName: string
  categoryName: string
  orderId?: string
  orderNumber?: string
  attendeeName: string
  attendeePhone: string
  paymentStatus: 'PAID' | 'FREE_ALLOCATION' | 'PENDING' | 'REFUNDED'
  entryStatus: 'NOT_ENTERED' | 'PARTIALLY_ENTERED' | 'CHECKED_IN'
  ticketStatus?: TicketLifecycleStatus
  peopleAllowed: number
  entriesRemaining: number
  validUntil: string
  qrPayload?: string
  entryHistory?: TicketEntryHistoryItem[]
}

export interface OrderRecord {
  id: string
  orderNumber: string
  eventId: string
  eventName: string
  customerName: string
  customerEmailMasked: string
  attendeeName?: string
  attendeePhoneMasked?: string
  zoneName: string
  categoryName: string
  ticketCount: number
  ticketIds?: string[]
  subtotal?: number
  fees?: number
  taxes?: number
  discounts?: number
  totalAmount: number
  paymentStatus: 'PAID' | 'PENDING' | 'REFUNDED' | 'FAILED'
  orderStatus: 'CONFIRMED' | 'PENDING' | 'CANCELLED'
  createdAt: string
  refundSupported?: boolean
  timeline?: Array<{ label: string; timestamp: string }>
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

export type NotificationCategory =
  | 'EVENT'
  | 'TICKET'
  | 'BOOKING'
  | 'PAYMENT'
  | 'STAFF'
  | 'SCANNER'
  | 'SECURITY'

export interface NotificationItem {
  id: string
  title: string
  message: string
  category: NotificationCategory
  createdAt: string
  read: boolean
  actionTo?: string
  targetRoles?: UserRole[]
}

export type VerificationOutcomeStatus =
  | 'VALID'
  | 'INVALID'
  | 'ALREADY_USED'
  | 'WRONG_EVENT'
  | 'EXPIRED'
  | 'CANCELLED'
  | 'NETWORK_ERROR'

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
  status: VerificationOutcomeStatus
  previousCheckInAt?: string
  previousOperator?: string
  message?: string
}

export interface ScanHistoryRecord {
  id: string
  ticketId: string
  eventId?: string
  eventName: string
  zoneName: string
  holderName: string
  admittedCount: number
  operatorName: string
  gate?: string
  status: 'VALID' | 'CONFIRMED' | 'INVALID' | 'ALREADY_USED' | 'WRONG_EVENT' | 'EXPIRED' | 'REJECTED'
  scannedAt: string
}

export interface AnalyticsOverview {
  totalEvents: number
  totalZones: number
  totalCapacity: number
  totalSold: number
  totalAvailable: number
  totalHeld: number
  totalFreeTickets: number
  events: Array<{
    eventId: string
    eventName: string
    status: EventStatus
    zonesCount: number
    capacity: number
    sold: number
    available: number
    hold: number
    freeAllocated: number
  }>
}

export type DataSourceMode = 'preview' | 'live'

export interface ApiPendingResult {
  status: 'SERVICE_UNAVAILABLE'
  feature: string
  message: string
  rawPayload?: string
}
