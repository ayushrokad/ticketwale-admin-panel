import type { CurrencyCode } from './dashboard';
import type { PermissionAction, PermissionResource } from './auth';

export interface OrganizationRecord {
  orgRef: string;
  name: string;
  logoUrl?: string;
  contactPerson: string;
  email: string;
  phoneMasked: string;
  country: string;
  state: string;
  city: string;
  totalEvents: number;
  activeEvents: number;
  totalBookings: number;
  ticketsSold: number;
  gmv: number | null;
  currency: CurrencyCode;
  collectionModel: 'platform' | 'organizer';
  financialConfigStatus: 'Configured' | 'Needs Configuration';
  accountStatus: 'Active' | 'Inactive' | 'Suspended';
  registrationDate: string;
  platformCollectedTotal?: number | null;
  organizerCollectedTotal?: number | null;
  platformRevenue?: number | null;
  commissionAssessed?: number | null;
  commissionCollected?: number | null;
  commissionReceivable?: number | null;
  organizerPayable?: number | null;
  refundsTotal?: number | null;
  payoutsTotal?: number | null;
  providerRefMasked?: string;
  commissionSettingLabel?: string;
  serviceFeeLabel?: string;
  taxSettingLabel?: string;
  effectiveFrom?: string;
}

export interface EventZoneRecord {
  zoneId: string;
  zoneName: string;
  description: string;
  capacity: number;
  sold: number;
  reserved: number;
  available: number;
  free: number;
  status: 'Active' | 'Sold Out' | 'Low Inventory' | 'Anomaly';
}

export interface TicketCategoryRecord {
  categoryId: string;
  categoryName: string;
  zoneName: string;
  description: string;
  price: number;
  currency: CurrencyCode;
  capacity: number;
  sold: number;
  available: number;
  bookingWindowStart: string;
  bookingWindowEnd: string;
  status: 'On Sale' | 'Sold Out' | 'Paused' | 'Closed';
}

export interface EventRecord {
  eventRef: string;
  title: string;
  description?: string;
  imageUrl?: string;
  organizerName: string;
  organizerRef: string;
  category: string;
  venue: string;
  address?: string;
  country: string;
  state: string;
  city: string;
  startDate: string;
  endDate: string;
  status: 'Published' | 'Draft' | 'Upcoming' | 'Ongoing' | 'Completed' | 'Cancelled';
  capacity: number;
  sold: number;
  available: number;
  reserved?: number;
  free?: number;
  sellThroughPct: number | null;
  gmv: number | null;
  currency: CurrencyCode;
  collectionModel: 'platform' | 'organizer';
  configSource: 'inherited' | 'event_override';
  bookingWindow?: string;
  zonesCount?: number;
  hasBookingsStarted?: boolean;
  zones?: EventZoneRecord[];
  categories?: TicketCategoryRecord[];
}

export interface CustomerRecord {
  customerRef: string;
  name: string;
  email: string;
  phoneMasked: string;
  registrationDate: string;
  country: string;
  state: string;
  city: string;
  totalBookings: number;
  ticketsPurchased: number;
  qualifyingSpend: number | null;
  refundTotal: number | null;
  currency: CurrencyCode;
  lastBookingDate: string | null;
  accountStatus: 'Active' | 'Inactive' | 'Suspended';
  buyerSegment: 'First-Time' | 'Returning';
  emailVerified?: boolean;
  phoneVerified?: boolean;
}

export interface BookingOrderRecord {
  bookingRef: string;
  customerName: string;
  customerContactMasked: string;
  customerRef: string;
  eventTitle: string;
  eventRef: string;
  organizerName: string;
  ticketQuantity: number;
  grossAmount: number;
  baseValue?: number | null;
  discount?: number | null;
  customerFees?: number | null;
  tax?: number | null;
  refundAmount?: number | null;
  qualifyingValue?: number | null;
  currency: CurrencyCode;
  collectionModel: 'platform' | 'organizer';
  paymentProvider: string;
  providerTxnRefMasked?: string;
  configVersionId?: string;
  paymentStatus: 'Verified Paid' | 'Pending Verification' | 'Failed' | 'Refunded';
  bookingStatus: 'Confirmed' | 'Pending' | 'Failed' | 'Cancelled' | 'Refunded' | 'Partially Refunded';
  bookingDate: string;
  refundRef?: string;
  refundReason?: string;
  entryStatus?: string;
  entryGate?: string;
  entryTimestamp?: string;
}

export interface IssuedTicketRecord {
  ticketRef: string;
  bookingRef: string;
  customerMasked: string;
  eventTitle: string;
  zoneName: string;
  ticketCategory: string;
  price: number;
  currency: CurrencyCode;
  issuedDate: string;
  ticketStatus: 'Valid' | 'Cancelled' | 'Refunded' | 'Transferred';
  checkInStatus: 'Checked In' | 'Not Checked In' | 'Invalidated';
  qrLookupTokenMasked?: string;
  validatedAt?: string | null;
  gateName?: string;
}

export interface ComplimentaryAllocationRecord {
  allocationRef: string;
  eventTitle: string;
  zoneName: string;
  recipient: string;
  assignedBy: string;
  assignedQty: number;
  returnedQty: number;
  remainingBalance: number;
  allocationDate: string;
  status: 'Active' | 'Returned' | 'Partially Returned';
  syncScope: 'Local Device' | 'Server Synced';
}

export interface FinanceTransactionRecord {
  txnRef: string;
  bookingRef: string;
  customerMasked: string;
  organizerName: string;
  eventTitle: string;
  collectionModel: 'platform' | 'organizer';
  provider: string;
  providerRefMasked: string;
  grossAmount: number;
  fees: number | null;
  tax: number | null;
  netAmount: number | null;
  currency: CurrencyCode;
  status: 'Verified Captured' | 'Pending Verification' | 'Failed' | 'Refunded';
  reconciliationStatus?: 'Reconciled' | 'Unreconciled' | 'Variance';
  date: string;
}

export interface CollectionModelConfigRecord {
  configId: string;
  organizationName: string;
  eventOverrideTitle: string | null;
  effectiveModel: 'platform' | 'organizer';
  provider: string;
  inheritance: 'Inherited' | 'Event Override';
  effectiveFrom: string;
  effectiveUntil: string | null;
  status: 'Active' | 'Scheduled' | 'Superseded';
  lastUpdated: string;
  updatedBy: string;
}

export interface CommissionRuleRecord {
  ruleRef: string;
  ruleName: string;
  scope: string;
  commissionType: 'Percentage' | 'Fixed' | 'Tiered' | 'Custom';
  rateDisplay: string;
  feeType: string;
  effectiveDate: string;
  status: 'Active' | 'Draft' | 'Superseded';
}

export interface OrganizerBalanceRecord {
  balanceRef: string;
  organizationName: string;
  gmv: number | null;
  grossPayable: number | null;
  deductions: number | null;
  refundAdjustments: number | null;
  netPayable: number | null;
  amountPaid: number | null;
  outstanding: number | null;
  currency: CurrencyCode;
  lastSettlementDate: string | null;
}

export interface RefundRecord {
  refundRef: string;
  bookingRef: string;
  customerMasked: string;
  organizerName: string;
  eventTitle: string;
  collectionModel: 'platform' | 'organizer';
  requestedAmount: number;
  approvedAmount: number | null;
  completedAmount: number | null;
  currency: CurrencyCode;
  reason: string;
  status: 'Requested' | 'Pending Gateway' | 'Completed' | 'Failed';
  requestedDate: string;
  completedDate: string | null;
}

export interface PayoutRecord {
  payoutRef: string;
  organizationName: string;
  amount: number;
  currency: CurrencyCode;
  destinationMasked: string;
  status: 'Pending' | 'Completed' | 'Failed';
  initiatedDate: string;
  completedDate: string | null;
  providerRefMasked: string | null;
  failureReason?: string;
}

export interface SettlementRecord {
  settlementRef: string;
  organizationOrProvider: string;
  period: string;
  expectedAmount: number;
  actualAmount: number;
  fees: number | null;
  refundAdjustments: number | null;
  variance: number;
  currency: CurrencyCode;
  status: 'Settled' | 'Pending' | 'Variance Flagged';
  settlementDate: string;
}

export interface ReconciliationRecord {
  recordRef: string;
  recordType: string;
  expectedValue: number;
  actualValue: number;
  difference: number;
  currency: CurrencyCode;
  relatedTransactionRef: string;
  source: string;
  reconciliationStatus: 'Matched' | 'Unreconciled' | 'Variance' | 'Reviewed';
  date: string;
}

export interface PlatformTeamMemberRecord {
  teamRef: string;
  fullName: string;
  email: string;
  roleId: string;
  roleLabel: string;
  scope: string;
  accountStatus: 'Active' | 'Inactive' | 'Pending Invitation';
  lastLogin: string | null;
  createdDate: string;
  permissionSummary: string;
}

export interface GateScanRecord {
  scanRef: string;
  ticketRefMasked: string;
  bookingRef: string;
  eventTitle: string;
  zoneName: string;
  gateName: string;
  operatorName: string;
  result: 'valid' | 'used' | 'invalid' | 'cancelled' | 'refunded' | 'not-found' | 'wrong-event' | 'expired';
  scanTimestamp: string;
}

export interface GateStaffRecord {
  staffRef: string;
  name: string;
  email: string;
  phoneMasked: string;
  assignedEvent: string;
  assignedGate: string;
  assignmentStatus: 'Assigned' | 'Unassigned' | 'Suspended';
  checkInCount: number;
  lastActivity: string | null;
  accountStatus: 'Active' | 'Inactive';
}

export interface AlertRecord {
  alertRef: string;
  title: string;
  category: 'Financial' | 'Inventory' | 'Operations' | 'System';
  severity: 'Critical' | 'High' | 'Warning' | 'Info';
  relatedOrganization: string | null;
  relatedEvent: string | null;
  relatedRecordRef?: string | null;
  firstDetected: string;
  lastDetected: string;
  assignedAdmin: string | null;
  status: 'Open' | 'Acknowledged' | 'Investigating' | 'Resolved' | 'Reopened';
  description?: string;
  detectionSource?: string;
  thresholdRule?: string;
  notes?: string[];
}

export interface SupportConversationRecord {
  conversationRef: string;
  userName: string;
  userType: 'Customer' | 'Organizer';
  contactMasked: string;
  subject: string;
  category: string;
  priority: 'Urgent' | 'High' | 'Normal' | 'Low';
  assignedAgent: string | null;
  lastMessage: string;
  lastUpdated: string;
  status: 'Open' | 'Unassigned' | 'Waiting Response' | 'Resolved' | 'Escalated';
  linkedBookingRef?: string | null;
  linkedEventTitle?: string | null;
  messages?: Array<{ id: string; sender: string; body: string; timestamp: string; internalNote?: boolean }>;
}

export interface NotificationRecord {
  notificationRef: string;
  recipientName: string;
  recipientContactMasked: string;
  recipientType: 'Customer' | 'Organizer' | 'Team' | 'Gate Staff';
  category: 'Booking' | 'Payment' | 'Refund' | 'Event' | 'Ticket' | 'Gate Operations' | 'Organization' | 'Security' | 'System';
  channel: 'Email' | 'SMS' | 'Push' | 'In-App';
  subject: string;
  contentPreview?: string;
  templateName?: string;
  createdDate: string;
  sentDate: string | null;
  deliveryStatus: 'Sent' | 'Delivered' | 'Failed' | 'Pending';
  relatedRecordRef?: string | null;
}

export interface ReportHistoryRecord {
  reportRef: string;
  reportName: string;
  category: 'Business' | 'Financial' | 'Operational' | 'Administrative';
  requestedBy: string;
  appliedFiltersSummary: string;
  requestedTime: string;
  completedTime: string | null;
  status: 'Ready' | 'Processing' | 'Failed' | 'Expired';
  format: 'CSV' | 'XLSX' | 'PDF';
  expiration: string | null;
  downloadUrl?: string | null;
}

export interface RoleDefinitionRecord {
  roleId: string;
  roleName: string;
  description: string;
  roleType: 'System' | 'Custom';
  assignedMembers: number;
  status: 'Active' | 'Inactive';
  lastUpdated: string;
  updatedBy: string;
  permissions: Partial<Record<PermissionResource, PermissionAction[]>>;
}
