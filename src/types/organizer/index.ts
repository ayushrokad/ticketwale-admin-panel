export type OrganizerRole = 'organizer' | 'admin' | 'sub_admin' | 'gate_staff';

export type OrganizerPermissionResource =
  | 'dashboard'
  | 'organization_setup'
  | 'events'
  | 'create_event'
  | 'zones'
  | 'tickets'
  | 'analytics'
  | 'team'
  | 'assignments'
  | 'free_tickets'
  | 'orders'
  | 'notifications'
  | 'profile'
  | 'scanner';

export interface OrganizerUser {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role: OrganizerRole;
  organizationId?: string;
  organizationName?: string;
  assignedGate?: string;
}

export interface OrganizerDashboardMetrics {
  revenue: number;
  ticketsSold: number;
  activeEvents: number;
  todaysCheckIns: number;
  organizationName?: string;
}

export interface OrganizationProfile {
  id?: string;
  name: string;
  contactPerson: string;
  phone: string;
  logoUrl?: string;
  termsAccepted?: boolean;
  notes?: string;
}

export interface OrganizerEventRecord {
  id: string;
  name: string;
  description?: string;
  category: string;
  status: 'draft' | 'published' | 'upcoming' | 'ongoing' | 'completed' | 'cancelled' | 'paused';
  isPublic?: boolean;
  startDate: string;
  endDate: string;
  bookingStartDate?: string;
  bookingEndDate?: string;
  venueName: string;
  pinCode?: string;
  city?: string;
  state?: string;
  address?: string;
  locationLink?: string;
  refundable?: boolean;
  mainImageUrl?: string;
  galleryImageUrl?: string;
  zoneCount?: number;
  ticketsSold?: number;
  totalCapacity?: number;
  revenue?: number;
}

export interface TicketCategoryItem {
  id?: string;
  name: string;
  ticketType: string;
  description?: string;
  price: number;
  personsPerTicket: number;
  totalQuantity: number;
  soldQuantity?: number;
  status?: 'active' | 'inactive' | 'sold_out';
}

export interface EventZoneRecord {
  id: string;
  eventId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  status?: 'active' | 'inactive' | 'sold_out' | 'paused';
  totalCapacity: number;
  ticketsSold: number;
  availableTickets: number;
  ticketsOnHold: number;
  minPrice?: number;
  maxPrice?: number;
  categories: TicketCategoryItem[];
}

export interface OrganizerTeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: 'admin' | 'sub_admin' | 'gate_staff';
  status: 'active' | 'inactive' | 'suspended';
  createdAt?: string;
  updatedAt?: string;
}

export interface StaffAssignmentRecord {
  assignmentId: string;
  eventId: string;
  eventName?: string;
  staffId: string;
  staffName: string;
  role: 'gate_staff' | 'sub_admin';
  assignedAt?: string;
}

export interface OrganizerAnalyticsSummary {
  totalEvents: number;
  totalZones: number;
  capacity: number;
  ticketsSold: number;
  availableTickets: number;
  holdTickets: number;
  freeTickets: number;
  events: Array<{
    eventId: string;
    eventName: string;
    imageUrl?: string;
    zonesCount: number;
    capacity: number;
    sold: number;
    available: number;
    hold: number;
    free?: number;
  }>;
}

export interface ZoneAnalyticsItem {
  zoneId: string;
  eventName: string;
  zoneName: string;
  status: string;
  capacity: number;
  sold: number;
  hold: number;
  available: number;
}

export interface OrganizerTicketRecord {
  ticketNumber: string;
  eventName: string;
  zoneName: string;
  categoryName: string;
  holderName: string;
  price: number;
  entryStatus: 'valid' | 'used' | 'cancelled' | 'expired';
  bookingRef: string;
}

export interface ComplimentaryAllocationRecord {
  id: string;
  eventId: string;
  eventName: string;
  zoneId: string;
  zoneName: string;
  categoryName?: string;
  recipientEmail: string;
  recipientName: string;
  recipientRole: 'admin' | 'sub_admin' | 'gate_staff';
  allocatedBy?: string;
  notes?: string;
  quantity: number;
  returnedQuantity: number;
  status: 'assigned' | 'partially_returned' | 'returned' | 'reverted';
  createdAt: string;
}
