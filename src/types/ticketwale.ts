export type UserRole = 'ORGANIZER' | 'ADMIN' | 'SUB_ADMIN' | 'GATE_STAFF'

export type AppModule =
  | 'dashboard'
  | 'organization_setup'
  | 'create_event'
  | 'events'
  | 'zones'
  | 'tickets'
  | 'analytics'
  | 'team'
  | 'assign_gate_staff'
  | 'free_tickets'
  | 'scanner'
  | 'scan_history'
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

export interface FreeTicketAllocation {
  id: string
  eventId: string
  eventName: string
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
  syncStatus: 'LOCAL_ONLY'
}

export type DataSourceMode = 'preview' | 'live'

export interface ApiPendingResult {
  status: 'PENDING_BACKEND_API'
  feature: string
  message: string
  rawPayload?: string
}
