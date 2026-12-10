export type CollectionModel = 'all' | 'platform' | 'organizer';

export type CurrencyCode = 'INR' | 'USD' | 'AED';

export type DatePreset =
  | 'today'
  | 'yesterday'
  | 'last_7d'
  | 'last_30d'
  | 'last_90d'
  | 'this_month'
  | 'last_month'
  | 'this_year'
  | 'custom';

export type ComparisonMode = 'previous_period' | 'previous_year' | 'none';

export type AvailabilityStatus =
  | 'CONFIRMED_IN_DOCS'
  | 'API_IMPLEMENTED'
  | 'PENDING_BACKEND'
  | 'VERIFY'
  | 'PROPOSED'
  | 'BUSINESS_DECISION_REQUIRED';

export type SectionDataStatus =
  | 'ready'
  | 'empty'
  | 'unavailable'
  | 'pending_rules'
  | 'error'
  | 'masked';

export interface MetricGovernanceSpec {
  id: string;
  name: string;
  sourceEndpoint: string;
  formula: string;
  dateBasis: string;
  currency: string;
  collectionModel: string;
  updateFrequency: string;
  availability: AvailabilityStatus;
  limitations: string;
}

export interface DashboardFilterState {
  datePreset: DatePreset;
  customStart: string;
  customEnd: string;
  comparison: ComparisonMode;
  collectionModel: CollectionModel;
  organizationId: string;
  eventId: string;
  eventCategory: string;
  eventStatus: string;
  country: string;
  state: string;
  city: string;
  bookingStatus: string;
  paymentStatus: string;
  ticketCategory: string;
  paymentGateway: string;
  currency: CurrencyCode;
}

export interface KpiValueItem {
  id: string;
  label: string;
  metricSpecId: string;
  valueDisplay: string | null;
  numericValue?: number | null;
  previousValueDisplay?: string | null;
  absoluteDelta?: string | null;
  percentDelta?: number | null;
  comparisonLabel?: string | null;
  trendDirection?: 'up' | 'down' | 'flat';
  status: 'ready' | 'unavailable' | 'pending_rules' | 'error' | 'masked';
  unavailableReason?: string;
  errorMessage?: string;
  freshness: string;
  drilldownPath: string;
}

export interface FinancialSeriesPoint {
  label: string;
  gmv: number;
  platformCollectedCash: number;
  organizerCollectedValue: number;
  platformRevenue: number | null;
  bookings?: number | null;
  ticketsSold?: number | null;
}

export interface BookingStatusSlice {
  status: 'Confirmed' | 'Pending Verification' | 'Failed' | 'Cancelled' | 'Refunded';
  tone: 'success' | 'warning' | 'danger' | 'neutral' | 'info';
  count: number;
  value: number;
}

export interface InventoryEventSummary {
  eventRef: string;
  eventTitle: string;
  organizerName: string;
  collectionModel: 'platform' | 'organizer';
  configSource: 'inherited' | 'event_override';
  capacity: number;
  sold: number;
  reserved: number;
  available: number; // Can be negative; never auto-zeroed
  free: number;
  category: string;
  status: 'Published' | 'Ongoing' | 'Upcoming' | 'Draft' | 'Completed' | 'Cancelled';
  gmv: number;
  eventDate: string;
  city: string;
  state: string;
  country: string;
}

export interface OrganizationSummary {
  orgRef: string;
  name: string;
  defaultModel: 'platform' | 'organizer';
  eventsCount: number;
  bookingsCount: number;
  ticketsSold: number;
  gmv: number;
  platformRevenueContribution: number | null;
  growthPct: number | null;
  city: string;
  country: string;
}

export interface MaskedBookingRow {
  bookingRef: string;
  customerMasked: string;
  eventTitle: string;
  ticketQty: number;
  bookingValue: number;
  currency: CurrencyCode;
  paymentStatus: 'Verified Paid' | 'Pending Verification' | 'Failed' | 'Refunded';
  collectionModel: 'platform' | 'organizer';
  timestamp: string;
}

export interface MaskedTransactionRow {
  txnRef: string;
  bookingRef: string;
  collectionModel: 'platform' | 'organizer';
  provider: string;
  amount: number;
  currency: CurrencyCode;
  status: 'Verified Captured' | 'Pending Verification' | 'Failed' | 'Refunded';
  timestamp: string;
}

export interface MaskedRefundRow {
  refundRef: string;
  bookingRef: string;
  customerMasked: string;
  amount: number;
  currency: CurrencyCode;
  status: 'Completed' | 'Pending Gateway' | 'Failed';
  timestamp: string;
}

export interface MaskedPayoutRow {
  payoutRef: string;
  organizerName: string;
  amount: number;
  currency: CurrencyCode;
  status: 'Completed' | 'Pending' | 'Failed';
  settlementDate: string;
}

export interface ActivityFeedItem {
  id: string;
  type:
    | 'org_created'
    | 'event_published'
    | 'customer_registered'
    | 'booking_confirmed'
    | 'payment_verified'
    | 'payment_failed'
    | 'refund_completed'
    | 'payout_completed'
    | 'inventory_changed'
    | 'staff_changed'
    | 'admin_action';
  summary: string;
  entityRef: string;
  actor: string;
  timestamp: string;
}

export interface AlertItem {
  id: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  detectedAt: string;
  relatedEntity: string;
  destinationPath: string;
  status: 'Open' | 'Investigating' | 'Pending Rule';
}

export interface TableSection<T> {
  status: 'ready' | 'empty' | 'unavailable' | 'error';
  rows: T[];
  reason?: string;
  errorMessage?: string;
}

export interface DashboardSnapshot {
  lastUpdated: string;
  backendConnected: boolean;
  filterOptions: {
    organizations: Array<{ orgRef: string; name: string }>;
    events: Array<{ eventRef: string; eventTitle: string; organizerName: string; city: string; state: string; country: string }>;
    countries: string[];
    states: string[];
    cities: string[];
  };
  executiveKpis: KpiValueItem[];
  financialSeriesState: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    points: FinancialSeriesPoint[];
    reason?: string;
    errorMessage?: string;
  };
  hybridComparison: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    reason?: string;
    errorMessage?: string;
    platformCollectionCount: number;
    platformCollectedCash: number;
    organizerCollectionCount: number;
    organizerCollectedValue: number;
    eventOverrideCount: number;
  };
  financialPosition: {
    status: 'ready' | 'unavailable' | 'error';
    errorMessage?: string;
    recognizedPlatformRevenue: string | null;
    commissionAssessed: string | null;
    commissionCollected: string | null;
    commissionReceivable: string | null;
    organizerNetPayable: string | null;
    outstandingSettlement: string | null;
    completedRefunds: string | null;
    pendingRefunds: string | null;
    completedPayouts: string | null;
    pendingPayouts: string | null;
    gatewayCharges: string | null;
    taxesCollected: string | null;
    discounts: string | null;
    averageOrderValue: string | null;
    paymentSuccessRate: string | null;
  };
  bookingStats: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    reason?: string;
    errorMessage?: string;
    attempts: number;
    confirmed: number;
    pending: number;
    failed: number;
    cancelled: number;
    refunded: number;
    partialRefunds: number;
    conversionRate: string | null;
    abandonmentRate: string | null;
    ticketsPerBooking: string | null;
    distribution: BookingStatusSlice[];
  };
  inventorySummary: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    reason?: string;
    errorMessage?: string;
    totalCapacity: number;
    sold: number;
    available: number;
    reserved: number;
    free: number;
    utilizationPct: number;
    sellThroughPct: number;
    soldOutEventsCount: number;
    lowInventoryEventsCount: number;
    negativeInventoryCount: number;
    events: InventoryEventSummary[];
  };
  topOrganizations: TableSection<OrganizationSummary>;
  customerInsights: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    reason?: string;
    errorMessage?: string;
    totalCustomers: number;
    newCustomers: number;
    firstTimeBuyers: number;
    returningBuyers: number;
    repeatRatePct: number | null;
    ltvStatus: 'BUSINESS_DECISION_REQUIRED';
    activeRuleStatus: 'BUSINESS_DECISION_REQUIRED';
    topCities: Array<{ city: string; bookings: number; gmv: number }>;
  };
  gateOperations: {
    status: 'ready' | 'empty' | 'unavailable' | 'error';
    reason?: string;
    errorMessage?: string;
    todayCheckIns: number;
    totalCheckIns: number;
    checkInRatePct: number | null;
    remainingEligible: number;
    scanOutcomes: {
      valid: number;
      usedDuplicate: number;
      invalid: number;
      wrongEvent: number;
      expired: number;
    };
  };
  tables: {
    recentBookings: TableSection<MaskedBookingRow>;
    recentTransactions: TableSection<MaskedTransactionRow>;
    recentRefunds: TableSection<MaskedRefundRow>;
    recentPayouts: TableSection<MaskedPayoutRow>;
  };
  recentActivity: TableSection<ActivityFeedItem>;
  alerts: TableSection<AlertItem>;
  systemHealth: {
    status: 'ready' | 'unavailable' | 'error';
    monitored: boolean;
    message: string;
    errorMessage?: string;
  };
}
