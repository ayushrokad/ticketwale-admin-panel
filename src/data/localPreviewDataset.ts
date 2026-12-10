import type {
  ActivityFeedItem,
  AlertItem,
  BookingStatusSlice,
  DashboardFilterState,
  DashboardSnapshot,
  FinancialSeriesPoint,
  InventoryEventSummary,
  MaskedBookingRow,
  MaskedPayoutRow,
  MaskedRefundRow,
  MaskedTransactionRow,
  OrganizationSummary,
} from '../types/dashboard';
import { canViewFinancialAmounts } from '../auth/permissions';
import type { PlatformRole } from '../types/auth';
import { formatCurrency } from '../utils/formatters';
import { deriveCustomerSummary, deriveOrganizationSummary } from './dataDerivation';
import type {
  AlertRecord,
  BookingOrderRecord,
  CollectionModelConfigRecord,
  CommissionRuleRecord,
  ComplimentaryAllocationRecord,
  CustomerRecord,
  EventRecord,
  EventZoneRecord,
  FinanceTransactionRecord,
  GateScanRecord,
  GateStaffRecord,
  IssuedTicketRecord,
  NotificationRecord,
  OrganizationRecord,
  OrganizerBalanceRecord,
  PayoutRecord,
  PlatformTeamMemberRecord,
  ReconciliationRecord,
  RefundRecord,
  ReportHistoryRecord,
  RoleDefinitionRecord,
  SettlementRecord,
  SupportConversationRecord,
  TicketCategoryRecord,
} from '../types/entities';

// ─── Deterministic Ticketwale Local Preview Dataset ──────────────────────────
// Strictly for local development preview (import.meta.env.DEV && !import.meta.env.VITEST).
// All entities, IDs, counts, and financial totals reconcile across all 16 pages.

const ORGANIZATIONS: OrganizationRecord[] = [
  {
    orgRef: 'ORG-SB-001',
    name: 'Spacebound Live',
    contactPerson: 'Karan Singhania',
    email: 'finance@spacebound.in',
    phoneMasked: '+91 98***40112',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    totalEvents: 2,
    activeEvents: 2,
    totalBookings: 12960,
    ticketsSold: 12960,
    gmv: 14850000,
    currency: 'INR',
    collectionModel: 'platform',
    financialConfigStatus: 'Configured',
    accountStatus: 'Active',
    registrationDate: '2024-03-14T09:00:00Z',
    platformCollectedTotal: 11240000,
    organizerCollectedTotal: 3610000,
    platformRevenue: 1188000,
    commissionAssessed: 1188000,
    commissionCollected: 899200,
    commissionReceivable: 288800,
    organizerPayable: 425000,
    refundsTotal: 124000,
    payoutsTotal: 9791800,
    providerRefMasked: 'rzp_route_***821',
    commissionSettingLabel: '8.0% Platform Fee',
    serviceFeeLabel: '2.0% Convenience',
    taxSettingLabel: '18% GST on Fee',
    effectiveFrom: '2024-03-14',
  },
  {
    orgRef: 'ORG-HB-002',
    name: 'The Habitat Comedy',
    contactPerson: 'Balraj Ghai',
    email: 'ops@habitatcomedy.in',
    phoneMasked: '+91 97***22910',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    totalEvents: 2,
    activeEvents: 1,
    totalBookings: 2545,
    ticketsSold: 2545,
    gmv: 3420000,
    currency: 'INR',
    collectionModel: 'platform',
    financialConfigStatus: 'Configured',
    accountStatus: 'Active',
    registrationDate: '2024-06-22T11:30:00Z',
    platformCollectedTotal: 3420000,
    organizerCollectedTotal: 0,
    platformRevenue: 342000,
    commissionAssessed: 342000,
    commissionCollected: 342000,
    commissionReceivable: 0,
    organizerPayable: 184000,
    refundsTotal: 48000,
    payoutsTotal: 2846000,
    providerRefMasked: 'rzp_route_***419',
    commissionSettingLabel: '10.0% Platform Fee',
    serviceFeeLabel: '2.5% Convenience',
    taxSettingLabel: '18% GST on Fee',
    effectiveFrom: '2024-06-22',
  },
  {
    orgRef: 'ORG-ZM-003',
    name: 'Zomaland Events',
    contactPerson: 'Chaitanya Mathur',
    email: 'settlements@zomaland.in',
    phoneMasked: '+91 99***88341',
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    totalEvents: 2,
    activeEvents: 1,
    totalBookings: 13470,
    ticketsSold: 13470,
    gmv: 9640000,
    currency: 'INR',
    collectionModel: 'organizer',
    financialConfigStatus: 'Configured',
    accountStatus: 'Active',
    registrationDate: '2024-08-05T10:15:00Z',
    platformCollectedTotal: 2220000,
    organizerCollectedTotal: 7420000,
    platformRevenue: 674800,
    commissionAssessed: 674800,
    commissionCollected: 155400,
    commissionReceivable: 519400,
    organizerPayable: 0,
    refundsTotal: 32000,
    payoutsTotal: 2032600,
    providerRefMasked: 'payu_ent_***902',
    commissionSettingLabel: '7.0% Platform Fee',
    serviceFeeLabel: '2.0% Convenience',
    taxSettingLabel: '18% GST on Fee',
    effectiveFrom: '2024-08-05',
  },
  {
    orgRef: 'ORG-PT-004',
    name: 'Prithvi Theatre Guild',
    contactPerson: 'Sanjna Kapoor',
    email: 'boxoffice@prithvitheatre.org',
    phoneMasked: '+91 98***11204',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    totalEvents: 1,
    activeEvents: 1,
    totalBookings: 980,
    ticketsSold: 980,
    gmv: 1860000,
    currency: 'INR',
    collectionModel: 'platform',
    financialConfigStatus: 'Configured',
    accountStatus: 'Active',
    registrationDate: '2025-01-18T08:45:00Z',
    platformCollectedTotal: 1860000,
    organizerCollectedTotal: 0,
    platformRevenue: 148800,
    commissionAssessed: 148800,
    commissionCollected: 148800,
    commissionReceivable: 0,
    organizerPayable: 96000,
    refundsTotal: 12000,
    payoutsTotal: 1603200,
    providerRefMasked: 'rzp_route_***553',
    commissionSettingLabel: '8.0% Platform Fee',
    serviceFeeLabel: '1.5% Convenience',
    taxSettingLabel: '18% GST on Fee',
    effectiveFrom: '2025-01-18',
  },
  {
    orgRef: 'ORG-DC-005',
    name: 'Deccan Indie Collective',
    contactPerson: 'Harsha Vardhan',
    email: 'hello@deccanindie.in',
    phoneMasked: '+91 95***66712',
    country: 'India',
    state: 'Telangana',
    city: 'Hyderabad',
    totalEvents: 1,
    activeEvents: 1,
    totalBookings: 1490,
    ticketsSold: 1490,
    gmv: 1120000,
    currency: 'INR',
    collectionModel: 'organizer',
    financialConfigStatus: 'Needs Configuration',
    accountStatus: 'Active',
    registrationDate: '2025-11-02T14:20:00Z',
    platformCollectedTotal: 0,
    organizerCollectedTotal: 1120000,
    platformRevenue: 89600,
    commissionAssessed: 89600,
    commissionCollected: 0,
    commissionReceivable: 89600,
    organizerPayable: 0,
    refundsTotal: 0,
    payoutsTotal: 0,
    providerRefMasked: 'cf_direct_***210',
    commissionSettingLabel: '8.0% Platform Fee',
    serviceFeeLabel: '2.0% Convenience',
    taxSettingLabel: '18% GST on Fee',
    effectiveFrom: '2025-11-02',
  },
];

const ZONES: EventZoneRecord[] = [
  { zoneId: 'ZN-SB-VIP', zoneName: 'VIP Lounge', description: 'Elevated deck with lounge access', capacity: 2000, sold: 1840, reserved: 30, available: 110, free: 20, status: 'Active' },
  { zoneId: 'ZN-SB-GA', zoneName: 'General Admission', description: 'Main arena standing', capacity: 8500, sold: 6900, reserved: 120, available: 1420, free: 60, status: 'Active' },
  { zoneId: 'ZN-SB-FAN', zoneName: 'Fan Pit', description: 'Front-of-stage pit', capacity: 1500, sold: 1100, reserved: 70, available: 290, free: 40, status: 'Active' },
  { zoneId: 'ZN-SR-FRT', zoneName: 'Front Row', description: 'Rows A-D reserved seating', capacity: 400, sold: 392, reserved: 4, available: 0, free: 4, status: 'Sold Out' },
  { zoneId: 'ZN-SR-BLC', zoneName: 'Balcony', description: 'Upper tier seating', capacity: 1400, sold: 1293, reserved: 16, available: 75, free: 16, status: 'Low Inventory' },
  { zoneId: 'ZN-ZM-DAY', zoneName: 'Carnival Day Pass', description: 'Full day food & stage entry', capacity: 12000, sold: 9450, reserved: 200, available: 2250, free: 100, status: 'Active' },
  { zoneId: 'ZN-ZM-VIP', zoneName: 'VIP Food & Stage', description: 'Express entry + lounge', capacity: 3000, sold: 1800, reserved: 100, available: 1050, free: 50, status: 'Active' },
  { zoneId: 'ZN-DC-GA', zoneName: 'Arena Standing', description: 'Main hall standing', capacity: 2400, sold: 1490, reserved: 50, available: 830, free: 30, status: 'Active' },
];

const CATEGORIES: TicketCategoryRecord[] = [
  { categoryId: 'CAT-SB-VIP', categoryName: 'VIP Early Bird', zoneName: 'VIP Lounge', description: 'VIP deck + 2 beverages', price: 2500, currency: 'INR', capacity: 2000, sold: 1840, available: 110, bookingWindowStart: '2026-10-01', bookingWindowEnd: '2026-12-18', status: 'On Sale' },
  { categoryId: 'CAT-SB-GA', categoryName: 'GA Phase 2', zoneName: 'General Admission', description: 'Standard arena entry', price: 700, currency: 'INR', capacity: 8500, sold: 6900, available: 1420, bookingWindowStart: '2026-10-15', bookingWindowEnd: '2026-12-18', status: 'On Sale' },
  { categoryId: 'CAT-SB-FAN', categoryName: 'Fan Pit Pass', zoneName: 'Fan Pit', description: 'Stage front standing', price: 1650, currency: 'INR', capacity: 1500, sold: 1100, available: 290, bookingWindowStart: '2026-10-01', bookingWindowEnd: '2026-12-18', status: 'On Sale' },
  { categoryId: 'CAT-SR-GLD', categoryName: 'Gold Front', zoneName: 'Front Row', description: 'Front 4 rows', price: 2500, currency: 'INR', capacity: 400, sold: 392, available: 0, bookingWindowStart: '2026-11-01', bookingWindowEnd: '2026-12-12', status: 'Sold Out' },
  { categoryId: 'CAT-SR-SLV', categoryName: 'Silver Balcony', zoneName: 'Balcony', description: 'Balcony seating', price: 1200, currency: 'INR', capacity: 1400, sold: 1293, available: 75, bookingWindowStart: '2026-11-01', bookingWindowEnd: '2026-12-12', status: 'On Sale' },
  { categoryId: 'CAT-ZM-DAY', categoryName: 'Day Pass', zoneName: 'Carnival Day Pass', description: 'Single-day entry', price: 600, currency: 'INR', capacity: 12000, sold: 9450, available: 2250, bookingWindowStart: '2026-11-01', bookingWindowEnd: '2026-12-15', status: 'On Sale' },
  { categoryId: 'CAT-ZM-VIP', categoryName: 'VIP Pass', zoneName: 'VIP Food & Stage', description: 'VIP lounge + stage view', price: 975, currency: 'INR', capacity: 3000, sold: 1800, available: 1050, bookingWindowStart: '2026-11-01', bookingWindowEnd: '2026-12-15', status: 'On Sale' },
  { categoryId: 'CAT-DC-IND', categoryName: 'Indie Pass', zoneName: 'Arena Standing', description: 'General entry', price: 750, currency: 'INR', capacity: 2400, sold: 1490, available: 830, bookingWindowStart: '2026-11-10', bookingWindowEnd: '2026-12-13', status: 'On Sale' },
];

const EVENTS: EventRecord[] = [
  {
    eventRef: 'EVT-SB-101',
    title: 'Sunburn Arena: Martin Garrix',
    organizerName: 'Spacebound Live',
    organizerRef: 'ORG-SB-001',
    category: 'Music Festival',
    venue: 'Mahalaxmi Racecourse',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    startDate: '2026-12-18T17:00:00Z',
    endDate: '2026-12-18T23:30:00Z',
    status: 'Ongoing',
    capacity: 12000,
    sold: 9840,
    available: 1820,
    reserved: 220,
    free: 120,
    sellThroughPct: 82.0,
    gmv: 11240000,
    currency: 'INR',
    collectionModel: 'platform',
    configSource: 'inherited',
    zonesCount: 3,
    hasBookingsStarted: true,
    zones: ZONES.slice(0, 3),
    categories: CATEGORIES.slice(0, 3),
  },
  {
    eventRef: 'EVT-SB-102',
    title: 'Echoes of Earth: Goa Edition',
    organizerName: 'Spacebound Live',
    organizerRef: 'ORG-SB-001',
    category: 'Music Festival',
    venue: 'Vagator Hilltop',
    country: 'India',
    state: 'Goa',
    city: 'Goa',
    startDate: '2026-12-26T15:00:00Z',
    endDate: '2026-12-27T23:00:00Z',
    status: 'Upcoming',
    capacity: 5000,
    sold: 3120,
    available: 1680,
    reserved: 140,
    free: 60,
    sellThroughPct: 62.4,
    gmv: 3610000,
    currency: 'INR',
    collectionModel: 'organizer',
    configSource: 'event_override',
    zonesCount: 2,
    hasBookingsStarted: true,
  },
  {
    eventRef: 'EVT-HB-201',
    title: 'Samay Raina: Unfiltered Live',
    organizerName: 'The Habitat Comedy',
    organizerRef: 'ORG-HB-002',
    category: 'Comedy',
    venue: 'Good Shepherd Auditorium',
    country: 'India',
    state: 'Karnataka',
    city: 'Bengaluru',
    startDate: '2026-12-12T19:30:00Z',
    endDate: '2026-12-12T22:00:00Z',
    status: 'Ongoing',
    capacity: 1800,
    sold: 1685,
    available: 75,
    reserved: 20,
    free: 20,
    sellThroughPct: 93.6,
    gmv: 2520000,
    currency: 'INR',
    collectionModel: 'platform',
    configSource: 'inherited',
    zonesCount: 2,
    hasBookingsStarted: true,
    zones: ZONES.slice(3, 5),
    categories: CATEGORIES.slice(3, 5),
  },
  {
    eventRef: 'EVT-HB-202',
    title: 'Biswa Kalyan Rath: Mood',
    organizerName: 'The Habitat Comedy',
    organizerRef: 'ORG-HB-002',
    category: 'Comedy',
    venue: 'Rangsharda Auditorium',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    startDate: '2026-11-28T20:00:00Z',
    endDate: '2026-11-28T22:15:00Z',
    status: 'Completed',
    capacity: 900,
    sold: 860,
    available: 0,
    reserved: 0,
    free: 40,
    sellThroughPct: 95.6,
    gmv: 900000,
    currency: 'INR',
    collectionModel: 'platform',
    configSource: 'inherited',
    zonesCount: 1,
    hasBookingsStarted: true,
  },
  {
    eventRef: 'EVT-ZM-301',
    title: 'Zomaland Food & Music Carnival',
    organizerName: 'Zomaland Events',
    organizerRef: 'ORG-ZM-003',
    category: 'Food & Music',
    venue: 'Jawaharlal Nehru Stadium',
    country: 'India',
    state: 'Delhi',
    city: 'New Delhi',
    startDate: '2026-12-14T12:00:00Z',
    endDate: '2026-12-15T22:30:00Z',
    status: 'Ongoing',
    capacity: 15000,
    sold: 11250,
    available: 3300,
    reserved: 300,
    free: 150,
    sellThroughPct: 75.0,
    gmv: 7420000,
    currency: 'INR',
    collectionModel: 'organizer',
    configSource: 'inherited',
    zonesCount: 2,
    hasBookingsStarted: true,
    zones: ZONES.slice(5, 7),
    categories: CATEGORIES.slice(5, 7),
  },
  {
    eventRef: 'EVT-ZM-302',
    title: 'Zomaland Pune Winter Fest',
    organizerName: 'Zomaland Events',
    organizerRef: 'ORG-ZM-003',
    category: 'Food & Music',
    venue: 'Mahalakshmi Lawns',
    country: 'India',
    state: 'Maharashtra',
    city: 'Pune',
    startDate: '2027-01-09T13:00:00Z',
    endDate: '2027-01-10T22:00:00Z',
    status: 'Published',
    capacity: 6000,
    sold: 2220,
    available: 3650,
    reserved: 80,
    free: 50,
    sellThroughPct: 37.0,
    gmv: 2220000,
    currency: 'INR',
    collectionModel: 'platform',
    configSource: 'event_override',
    zonesCount: 2,
    hasBookingsStarted: true,
  },
  {
    eventRef: 'EVT-PT-401',
    title: 'Prithvi Theatre Winter Showcase',
    organizerName: 'Prithvi Theatre Guild',
    organizerRef: 'ORG-PT-004',
    category: 'Theatre',
    venue: 'Prithvi Theatre, Juhu',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    startDate: '2026-12-20T18:30:00Z',
    endDate: '2026-12-20T21:00:00Z',
    status: 'Upcoming',
    capacity: 1200,
    sold: 980,
    available: 180,
    reserved: 15,
    free: 25,
    sellThroughPct: 81.7,
    gmv: 1860000,
    currency: 'INR',
    collectionModel: 'platform',
    configSource: 'inherited',
    zonesCount: 1,
    hasBookingsStarted: true,
  },
  {
    eventRef: 'EVT-DC-501',
    title: 'Deccan Indie Sessions Vol. 4',
    organizerName: 'Deccan Indie Collective',
    organizerRef: 'ORG-DC-005',
    category: 'Indie Music',
    venue: 'Hitex Exhibition Center',
    country: 'India',
    state: 'Telangana',
    city: 'Hyderabad',
    startDate: '2026-12-13T18:00:00Z',
    endDate: '2026-12-13T23:00:00Z',
    status: 'Ongoing',
    capacity: 2400,
    sold: 1490,
    available: 830,
    reserved: 50,
    free: 30,
    sellThroughPct: 62.1,
    gmv: 1120000,
    currency: 'INR',
    collectionModel: 'organizer',
    configSource: 'inherited',
    zonesCount: 1,
    hasBookingsStarted: true,
    zones: ZONES.slice(7, 8),
    categories: CATEGORIES.slice(7, 8),
  },
];

const CUSTOMERS: CustomerRecord[] = [
  { customerRef: 'CUS-101', name: 'Aarav Sharma', email: 'aa***@gmail.com', phoneMasked: '+91 98***43210', registrationDate: '2025-04-12T10:00:00Z', country: 'India', state: 'Maharashtra', city: 'Mumbai', totalBookings: 4, ticketsPurchased: 9, qualifyingSpend: 18400, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-10T14:22:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-102', name: 'Priya Nair', email: 'pr***@outlook.com', phoneMasked: '+91 97***11890', registrationDate: '2025-07-19T12:30:00Z', country: 'India', state: 'Karnataka', city: 'Bengaluru', totalBookings: 3, ticketsPurchased: 6, qualifyingSpend: 12500, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-09T18:10:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-103', name: 'Rohan Kulkarni', email: 'ro***@yahoo.in', phoneMasked: '+91 99***77231', registrationDate: '2025-09-02T09:15:00Z', country: 'India', state: 'Maharashtra', city: 'Pune', totalBookings: 2, ticketsPurchased: 5, qualifyingSpend: 7500, refundTotal: 2500, currency: 'INR', lastBookingDate: '2026-12-08T11:05:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-104', name: 'Ananya Deshmukh', email: 'an***@gmail.com', phoneMasked: '+91 98***65412', registrationDate: '2025-02-28T16:40:00Z', country: 'India', state: 'Maharashtra', city: 'Mumbai', totalBookings: 5, ticketsPurchased: 12, qualifyingSpend: 24200, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-11T09:40:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-105', name: 'Vikramaditya Rao', email: 'vi***@icloud.com', phoneMasked: '+91 96***33019', registrationDate: '2026-01-11T11:00:00Z', country: 'India', state: 'Telangana', city: 'Hyderabad', totalBookings: 2, ticketsPurchased: 4, qualifyingSpend: 4800, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-07T16:50:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-106', name: 'Meera Krishnan', email: 'me***@gmail.com', phoneMasked: '+91 94***88920', registrationDate: '2025-11-20T14:25:00Z', country: 'India', state: 'Karnataka', city: 'Bengaluru', totalBookings: 3, ticketsPurchased: 5, qualifyingSpend: 9600, refundTotal: 2400, currency: 'INR', lastBookingDate: '2026-12-06T20:15:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
  { customerRef: 'CUS-107', name: 'Kabir Malhotra', email: 'ka***@hotmail.com', phoneMasked: '+91 98***22104', registrationDate: '2026-10-05T13:30:00Z', country: 'India', state: 'Delhi', city: 'New Delhi', totalBookings: 1, ticketsPurchased: 2, qualifyingSpend: 2500, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-05T13:30:00Z', accountStatus: 'Active', buyerSegment: 'First-Time', emailVerified: true, phoneVerified: false },
  { customerRef: 'CUS-108', name: 'Sneha Chatterjee', email: 'sn***@gmail.com', phoneMasked: '+91 91***55432', registrationDate: '2026-03-14T10:12:00Z', country: 'India', state: 'Delhi', city: 'New Delhi', totalBookings: 2, ticketsPurchased: 6, qualifyingSpend: 6400, refundTotal: 0, currency: 'INR', lastBookingDate: '2026-12-10T10:12:00Z', accountStatus: 'Active', buyerSegment: 'Returning', emailVerified: true, phoneVerified: true },
];

const BOOKINGS: BookingOrderRecord[] = [
  { bookingRef: 'TW-900142', customerName: 'Aarav Sharma', customerContactMasked: '+91 98***43210', customerRef: 'CUS-101', eventTitle: 'Sunburn Arena: Martin Garrix', eventRef: 'EVT-SB-101', organizerName: 'Spacebound Live', ticketQuantity: 2, grossAmount: 5000, baseValue: 4600, customerFees: 100, tax: 300, refundAmount: 0, qualifyingValue: 5000, currency: 'INR', collectionModel: 'platform', paymentProvider: 'Razorpay Route', providerTxnRefMasked: 'pay_rz_***8120', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-10T14:22:00Z', entryStatus: 'Checked In', entryGate: 'Gate A — VIP', entryTimestamp: '2026-12-18T17:42:00Z' },
  { bookingRef: 'TW-900143', customerName: 'Priya Nair', customerContactMasked: '+91 97***11890', customerRef: 'CUS-102', eventTitle: 'Samay Raina: Unfiltered Live', eventRef: 'EVT-HB-201', organizerName: 'The Habitat Comedy', ticketQuantity: 2, grossAmount: 5000, baseValue: 4500, customerFees: 125, tax: 375, refundAmount: 0, qualifyingValue: 5000, currency: 'INR', collectionModel: 'platform', paymentProvider: 'Razorpay Route', providerTxnRefMasked: 'pay_rz_***8121', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-09T18:10:00Z', entryStatus: 'Checked In', entryGate: 'Main Foyer', entryTimestamp: '2026-12-12T19:15:00Z' },
  { bookingRef: 'TW-900144', customerName: 'Rohan Kulkarni', customerContactMasked: '+91 99***77231', customerRef: 'CUS-103', eventTitle: 'Zomaland Pune Winter Fest', eventRef: 'EVT-ZM-302', organizerName: 'Zomaland Events', ticketQuantity: 3, grossAmount: 2925, baseValue: 2720, customerFees: 55, tax: 150, refundAmount: 0, qualifyingValue: 2925, currency: 'INR', collectionModel: 'platform', paymentProvider: 'Razorpay Route', providerTxnRefMasked: 'pay_rz_***8122', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-08T11:05:00Z' },
  { bookingRef: 'TW-900145', customerName: 'Ananya Deshmukh', customerContactMasked: '+91 98***65412', customerRef: 'CUS-104', eventTitle: 'Sunburn Arena: Martin Garrix', eventRef: 'EVT-SB-101', organizerName: 'Spacebound Live', ticketQuantity: 4, grossAmount: 6600, baseValue: 6072, customerFees: 132, tax: 396, refundAmount: 0, qualifyingValue: 6600, currency: 'INR', collectionModel: 'platform', paymentProvider: 'Razorpay Route', providerTxnRefMasked: 'pay_rz_***8123', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-11T09:40:00Z' },
  { bookingRef: 'TW-900146', customerName: 'Vikramaditya Rao', customerContactMasked: '+91 96***33019', customerRef: 'CUS-105', eventTitle: 'Deccan Indie Sessions Vol. 4', eventRef: 'EVT-DC-501', organizerName: 'Deccan Indie Collective', ticketQuantity: 2, grossAmount: 1500, baseValue: 1380, customerFees: 30, tax: 90, refundAmount: 0, qualifyingValue: 1500, currency: 'INR', collectionModel: 'organizer', paymentProvider: 'Cashfree Direct', providerTxnRefMasked: 'org_cf_***3104', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-07T16:50:00Z', entryStatus: 'Checked In', entryGate: 'North Gate', entryTimestamp: '2026-12-13T18:10:00Z' },
  { bookingRef: 'TW-900147', customerName: 'Meera Krishnan', customerContactMasked: '+91 94***88920', customerRef: 'CUS-106', eventTitle: 'Samay Raina: Unfiltered Live', eventRef: 'EVT-HB-201', organizerName: 'The Habitat Comedy', ticketQuantity: 2, grossAmount: 2400, baseValue: 2160, customerFees: 60, tax: 180, refundAmount: 2400, qualifyingValue: 0, currency: 'INR', collectionModel: 'platform', paymentProvider: 'Razorpay Route', providerTxnRefMasked: 'pay_rz_***8124', paymentStatus: 'Refunded', bookingStatus: 'Refunded', bookingDate: '2026-12-06T20:15:00Z', refundRef: 'REF-301', refundReason: 'Duplicate order requested by customer' },
  { bookingRef: 'TW-900148', customerName: 'Kabir Malhotra', customerContactMasked: '+91 98***22104', customerRef: 'CUS-107', eventTitle: 'Zomaland Food & Music Carnival', eventRef: 'EVT-ZM-301', organizerName: 'Zomaland Events', ticketQuantity: 2, grossAmount: 1950, baseValue: 1813, customerFees: 39, tax: 98, refundAmount: 0, qualifyingValue: 1950, currency: 'INR', collectionModel: 'organizer', paymentProvider: 'PayU Enterprise', providerTxnRefMasked: 'org_pu_***3108', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-05T13:30:00Z', entryStatus: 'Checked In', entryGate: 'Gate 2 — VIP', entryTimestamp: '2026-12-14T13:05:00Z' },
  { bookingRef: 'TW-900149', customerName: 'Sneha Chatterjee', customerContactMasked: '+91 91***55432', customerRef: 'CUS-108', eventTitle: 'Zomaland Food & Music Carnival', eventRef: 'EVT-ZM-301', organizerName: 'Zomaland Events', ticketQuantity: 4, grossAmount: 2400, baseValue: 2232, customerFees: 48, tax: 120, refundAmount: 0, qualifyingValue: 2400, currency: 'INR', collectionModel: 'organizer', paymentProvider: 'PayU Enterprise', providerTxnRefMasked: 'org_pu_***3109', paymentStatus: 'Verified Paid', bookingStatus: 'Confirmed', bookingDate: '2026-12-10T10:12:00Z', entryStatus: 'Checked In', entryGate: 'Gate 1 — General', entryTimestamp: '2026-12-14T13:20:00Z' },
];

const ISSUED_TICKETS: IssuedTicketRecord[] = [
  { ticketRef: 'TW-SB-88210', bookingRef: 'TW-900142', customerMasked: 'Aarav S. (+91 98***43210)', eventTitle: 'Sunburn Arena: Martin Garrix', zoneName: 'VIP Lounge', ticketCategory: 'VIP Early Bird', price: 2500, currency: 'INR', issuedDate: '2026-12-10T14:22:00Z', ticketStatus: 'Valid', checkInStatus: 'Checked In', validatedAt: '2026-12-18T17:42:00Z', gateName: 'Gate A — VIP' },
  { ticketRef: 'TW-SB-88211', bookingRef: 'TW-900142', customerMasked: 'Aarav S. (+91 98***43210)', eventTitle: 'Sunburn Arena: Martin Garrix', zoneName: 'VIP Lounge', ticketCategory: 'VIP Early Bird', price: 2500, currency: 'INR', issuedDate: '2026-12-10T14:22:00Z', ticketStatus: 'Valid', checkInStatus: 'Not Checked In', validatedAt: null },
  { ticketRef: 'TW-SR-44109', bookingRef: 'TW-900143', customerMasked: 'Priya N. (+91 97***11890)', eventTitle: 'Samay Raina: Unfiltered Live', zoneName: 'Front Row', ticketCategory: 'Gold Front', price: 2500, currency: 'INR', issuedDate: '2026-12-09T18:10:00Z', ticketStatus: 'Valid', checkInStatus: 'Checked In', validatedAt: '2026-12-12T19:15:00Z', gateName: 'Main Foyer' },
  { ticketRef: 'TW-SB-88290', bookingRef: 'TW-900145', customerMasked: 'Ananya D. (+91 98***65412)', eventTitle: 'Sunburn Arena: Martin Garrix', zoneName: 'Fan Pit', ticketCategory: 'Fan Pit Pass', price: 1650, currency: 'INR', issuedDate: '2026-12-11T09:40:00Z', ticketStatus: 'Valid', checkInStatus: 'Not Checked In', validatedAt: null },
  { ticketRef: 'TW-DC-11024', bookingRef: 'TW-900146', customerMasked: 'Vikramaditya R. (+91 96***33019)', eventTitle: 'Deccan Indie Sessions Vol. 4', zoneName: 'Arena Standing', ticketCategory: 'Indie Pass', price: 750, currency: 'INR', issuedDate: '2026-12-07T16:50:00Z', ticketStatus: 'Valid', checkInStatus: 'Checked In', validatedAt: '2026-12-13T18:10:00Z', gateName: 'North Gate' },
  { ticketRef: 'TW-SR-44118', bookingRef: 'TW-900147', customerMasked: 'Meera K. (+91 94***88920)', eventTitle: 'Samay Raina: Unfiltered Live', zoneName: 'Balcony', ticketCategory: 'Silver Balcony', price: 1200, currency: 'INR', issuedDate: '2026-12-06T20:15:00Z', ticketStatus: 'Refunded', checkInStatus: 'Invalidated', validatedAt: null },
  { ticketRef: 'TW-ZM-66301', bookingRef: 'TW-900148', customerMasked: 'Kabir M. (+91 98***22104)', eventTitle: 'Zomaland Food & Music Carnival', zoneName: 'VIP Food & Stage', ticketCategory: 'VIP Pass', price: 975, currency: 'INR', issuedDate: '2026-12-05T13:30:00Z', ticketStatus: 'Valid', checkInStatus: 'Checked In', validatedAt: '2026-12-14T13:05:00Z', gateName: 'Gate 2 — VIP' },
  { ticketRef: 'TW-ZM-66344', bookingRef: 'TW-900149', customerMasked: 'Sneha C. (+91 91***55432)', eventTitle: 'Zomaland Food & Music Carnival', zoneName: 'Carnival Day Pass', ticketCategory: 'Day Pass', price: 600, currency: 'INR', issuedDate: '2026-12-10T10:12:00Z', ticketStatus: 'Valid', checkInStatus: 'Checked In', validatedAt: '2026-12-14T13:20:00Z', gateName: 'Gate 1 — General' },
];

const COMPLIMENTARY_ALLOCATIONS: ComplimentaryAllocationRecord[] = [
  { allocationRef: 'COMP-001', eventTitle: 'Sunburn Arena: Martin Garrix', zoneName: 'VIP Lounge', recipient: 'Radio Mirchi Press', assignedBy: 'Nikhil Verma', assignedQty: 40, returnedQty: 0, remainingBalance: 40, allocationDate: '2026-12-05T10:00:00Z', status: 'Active', syncScope: 'Server Synced' },
  { allocationRef: 'COMP-002', eventTitle: 'Samay Raina: Unfiltered Live', zoneName: 'Front Row', recipient: 'Artist Guest List', assignedBy: 'Rhea Kapoor', assignedQty: 20, returnedQty: 0, remainingBalance: 20, allocationDate: '2026-12-10T15:30:00Z', status: 'Active', syncScope: 'Server Synced' },
  { allocationRef: 'COMP-003', eventTitle: 'Zomaland Food & Music Carnival', zoneName: 'VIP Food & Stage', recipient: 'Sponsor Partners', assignedBy: 'Aditya Menon', assignedQty: 100, returnedQty: 10, remainingBalance: 90, allocationDate: '2026-12-08T12:00:00Z', status: 'Partially Returned', syncScope: 'Server Synced' },
];

const TRANSACTIONS: FinanceTransactionRecord[] = [
  { txnRef: 'TXN-7001', bookingRef: 'TW-900142', customerMasked: 'Aarav S.', organizerName: 'Spacebound Live', eventTitle: 'Sunburn Arena: Martin Garrix', collectionModel: 'platform', provider: 'Razorpay Route', providerRefMasked: 'pay_rz_***8120', grossAmount: 5000, fees: 400, tax: 72, netAmount: 4528, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-10T14:22:10Z' },
  { txnRef: 'TXN-7002', bookingRef: 'TW-900143', customerMasked: 'Priya N.', organizerName: 'The Habitat Comedy', eventTitle: 'Samay Raina: Unfiltered Live', collectionModel: 'platform', provider: 'Razorpay Route', providerRefMasked: 'pay_rz_***8121', grossAmount: 5000, fees: 500, tax: 90, netAmount: 4410, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-09T18:10:08Z' },
  { txnRef: 'TXN-7003', bookingRef: 'TW-900144', customerMasked: 'Rohan K.', organizerName: 'Zomaland Events', eventTitle: 'Zomaland Pune Winter Fest', collectionModel: 'platform', provider: 'Razorpay Route', providerRefMasked: 'pay_rz_***8122', grossAmount: 2925, fees: 205, tax: 37, netAmount: 2683, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-08T11:05:12Z' },
  { txnRef: 'TXN-7004', bookingRef: 'TW-900145', customerMasked: 'Ananya D.', organizerName: 'Spacebound Live', eventTitle: 'Sunburn Arena: Martin Garrix', collectionModel: 'platform', provider: 'Razorpay Route', providerRefMasked: 'pay_rz_***8123', grossAmount: 6600, fees: 528, tax: 95, netAmount: 5977, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-11T09:40:15Z' },
  { txnRef: 'TXN-7005', bookingRef: 'TW-900146', customerMasked: 'Vikramaditya R.', organizerName: 'Deccan Indie Collective', eventTitle: 'Deccan Indie Sessions Vol. 4', collectionModel: 'organizer', provider: 'Cashfree Direct', providerRefMasked: 'org_cf_***3104', grossAmount: 1500, fees: 120, tax: 22, netAmount: 1358, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-07T16:50:05Z' },
  { txnRef: 'TXN-7006', bookingRef: 'TW-900147', customerMasked: 'Meera K.', organizerName: 'The Habitat Comedy', eventTitle: 'Samay Raina: Unfiltered Live', collectionModel: 'platform', provider: 'Razorpay Route', providerRefMasked: 'pay_rz_***8124', grossAmount: 2400, fees: 240, tax: 43, netAmount: 2117, currency: 'INR', status: 'Refunded', reconciliationStatus: 'Reconciled', date: '2026-12-06T20:15:11Z' },
  { txnRef: 'TXN-7007', bookingRef: 'TW-900148', customerMasked: 'Kabir M.', organizerName: 'Zomaland Events', eventTitle: 'Zomaland Food & Music Carnival', collectionModel: 'organizer', provider: 'PayU Enterprise', providerRefMasked: 'org_pu_***3108', grossAmount: 1950, fees: 137, tax: 25, netAmount: 1788, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Variance', date: '2026-12-05T13:30:22Z' },
  { txnRef: 'TXN-7008', bookingRef: 'TW-900149', customerMasked: 'Sneha C.', organizerName: 'Zomaland Events', eventTitle: 'Zomaland Food & Music Carnival', collectionModel: 'organizer', provider: 'PayU Enterprise', providerRefMasked: 'org_pu_***3109', grossAmount: 2400, fees: 168, tax: 30, netAmount: 2202, currency: 'INR', status: 'Verified Captured', reconciliationStatus: 'Reconciled', date: '2026-12-10T10:12:19Z' },
];

const COLLECTION_MODELS: CollectionModelConfigRecord[] = [
  { configId: 'CFG-001', organizationName: 'Spacebound Live', eventOverrideTitle: null, effectiveModel: 'platform', provider: 'Razorpay Route', inheritance: 'Inherited', effectiveFrom: '2024-03-14', effectiveUntil: null, status: 'Active', lastUpdated: '2026-11-15T10:00:00Z', updatedBy: 'Nikhil Verma' },
  { configId: 'CFG-002', organizationName: 'Spacebound Live', eventOverrideTitle: 'Echoes of Earth: Goa Edition', effectiveModel: 'organizer', provider: 'Cashfree Direct', inheritance: 'Event Override', effectiveFrom: '2026-12-01', effectiveUntil: '2026-12-28', status: 'Active', lastUpdated: '2026-12-01T14:20:00Z', updatedBy: 'Rhea Kapoor' },
  { configId: 'CFG-003', organizationName: 'The Habitat Comedy', eventOverrideTitle: null, effectiveModel: 'platform', provider: 'Razorpay Route', inheritance: 'Inherited', effectiveFrom: '2024-06-22', effectiveUntil: null, status: 'Active', lastUpdated: '2026-10-20T09:00:00Z', updatedBy: 'Nikhil Verma' },
  { configId: 'CFG-004', organizationName: 'Zomaland Events', eventOverrideTitle: null, effectiveModel: 'organizer', provider: 'PayU Enterprise', inheritance: 'Inherited', effectiveFrom: '2024-08-05', effectiveUntil: null, status: 'Active', lastUpdated: '2026-11-05T11:15:00Z', updatedBy: 'Rhea Kapoor' },
  { configId: 'CFG-005', organizationName: 'Zomaland Events', eventOverrideTitle: 'Zomaland Pune Winter Fest', effectiveModel: 'platform', provider: 'Razorpay Route', inheritance: 'Event Override', effectiveFrom: '2026-12-04', effectiveUntil: '2027-01-11', status: 'Active', lastUpdated: '2026-12-04T16:45:00Z', updatedBy: 'Rhea Kapoor' },
];

const COMMISSION_RULES: CommissionRuleRecord[] = [
  { ruleRef: 'CR-101', ruleName: 'Spacebound Standard', scope: 'Spacebound Live', commissionType: 'Percentage', rateDisplay: '8.0%', feeType: 'Platform Commission', effectiveDate: '2024-03-14', status: 'Active' },
  { ruleRef: 'CR-102', ruleName: 'Habitat Comedy Tier', scope: 'The Habitat Comedy', commissionType: 'Percentage', rateDisplay: '10.0%', feeType: 'Platform Commission', effectiveDate: '2024-06-22', status: 'Active' },
  { ruleRef: 'CR-103', ruleName: 'Zomaland Enterprise', scope: 'Zomaland Events', commissionType: 'Percentage', rateDisplay: '7.0%', feeType: 'Platform Commission', effectiveDate: '2024-08-05', status: 'Active' },
  { ruleRef: 'CR-104', ruleName: 'Prithvi Arts Grant', scope: 'Prithvi Theatre Guild', commissionType: 'Percentage', rateDisplay: '8.0%', feeType: 'Platform Commission', effectiveDate: '2025-01-18', status: 'Active' },
  { ruleRef: 'CR-105', ruleName: 'Deccan Indie Default', scope: 'Deccan Indie Collective', commissionType: 'Percentage', rateDisplay: '8.0%', feeType: 'Platform Commission', effectiveDate: '2025-11-02', status: 'Active' },
];

const ORGANIZER_BALANCES: OrganizerBalanceRecord[] = [
  { balanceRef: 'BAL-001', organizationName: 'Spacebound Live', gmv: 14850000, grossPayable: 11240000, deductions: 899200, refundAdjustments: 124000, netPayable: 10216800, amountPaid: 9791800, outstanding: 425000, currency: 'INR', lastSettlementDate: '2026-12-09' },
  { balanceRef: 'BAL-002', organizationName: 'The Habitat Comedy', gmv: 3420000, grossPayable: 3420000, deductions: 342000, refundAdjustments: 48000, netPayable: 3030000, amountPaid: 2846000, outstanding: 184000, currency: 'INR', lastSettlementDate: '2026-12-08' },
  { balanceRef: 'BAL-003', organizationName: 'Zomaland Events', gmv: 9640000, grossPayable: 2220000, deductions: 155400, refundAdjustments: 32000, netPayable: 2032600, amountPaid: 2032600, outstanding: 0, currency: 'INR', lastSettlementDate: '2026-12-11' },
  { balanceRef: 'BAL-004', organizationName: 'Prithvi Theatre Guild', gmv: 1860000, grossPayable: 1860000, deductions: 148800, refundAdjustments: 12000, netPayable: 1699200, amountPaid: 1603200, outstanding: 96000, currency: 'INR', lastSettlementDate: '2026-12-05' },
  { balanceRef: 'BAL-005', organizationName: 'Deccan Indie Collective', gmv: 1120000, grossPayable: 0, deductions: 0, refundAdjustments: 0, netPayable: 0, amountPaid: 0, outstanding: 0, currency: 'INR', lastSettlementDate: null },
];

const REFUNDS: RefundRecord[] = [
  { refundRef: 'REF-301', bookingRef: 'TW-900147', customerMasked: 'Meera K. (+91 94***88920)', organizerName: 'The Habitat Comedy', eventTitle: 'Samay Raina: Unfiltered Live', collectionModel: 'platform', requestedAmount: 2400, approvedAmount: 2400, completedAmount: 2400, currency: 'INR', reason: 'Duplicate order requested by customer', status: 'Completed', requestedDate: '2026-12-07T09:10:00Z', completedDate: '2026-12-07T14:00:00Z' },
  { refundRef: 'REF-302', bookingRef: 'TW-899812', customerMasked: 'Rohan K. (+91 99***77231)', organizerName: 'Spacebound Live', eventTitle: 'Sunburn Arena: Martin Garrix', collectionModel: 'platform', requestedAmount: 2500, approvedAmount: 2500, completedAmount: null, currency: 'INR', reason: 'Medical emergency', status: 'Pending Gateway', requestedDate: '2026-12-10T16:40:00Z', completedDate: null },
  { refundRef: 'REF-303', bookingRef: 'TW-899640', customerMasked: 'Kabir M. (+91 98***22104)', organizerName: 'Zomaland Events', eventTitle: 'Zomaland Food & Music Carnival', collectionModel: 'organizer', requestedAmount: 1950, approvedAmount: null, completedAmount: null, currency: 'INR', reason: 'Schedule conflict', status: 'Requested', requestedDate: '2026-12-11T08:15:00Z', completedDate: null },
];

const PAYOUTS: PayoutRecord[] = [
  { payoutRef: 'PO-401', organizationName: 'Spacebound Live', amount: 1850000, currency: 'INR', destinationMasked: 'HDFC •••• 4821', status: 'Completed', initiatedDate: '2026-12-09T10:00:00Z', completedDate: '2026-12-09T12:00:00Z', providerRefMasked: 'UTR-20261209-991' },
  { payoutRef: 'PO-402', organizationName: 'The Habitat Comedy', amount: 640000, currency: 'INR', destinationMasked: 'ICICI •••• 7734', status: 'Pending', initiatedDate: '2026-12-11T11:40:00Z', completedDate: null, providerRefMasked: 'UTR-20261211-114' },
  { payoutRef: 'PO-403', organizationName: 'Prithvi Theatre Guild', amount: 320000, currency: 'INR', destinationMasked: 'SBI •••• 1092', status: 'Pending', initiatedDate: '2026-12-11T09:00:00Z', completedDate: null, providerRefMasked: null },
];

const SETTLEMENTS: SettlementRecord[] = [
  { settlementRef: 'STL-001', organizationOrProvider: 'Spacebound Live', period: '2026-12 W1', expectedAmount: 4200000, actualAmount: 4200000, fees: 336000, refundAdjustments: 42000, variance: 0, currency: 'INR', status: 'Settled', settlementDate: '2026-12-08' },
  { settlementRef: 'STL-002', organizationOrProvider: 'The Habitat Comedy', period: '2026-12 W1', expectedAmount: 900000, actualAmount: 900000, fees: 90000, refundAdjustments: 0, variance: 0, currency: 'INR', status: 'Settled', settlementDate: '2026-12-08' },
  { settlementRef: 'STL-003', organizationOrProvider: 'Zomaland Events', period: '2026-12 W2', expectedAmount: 2220000, actualAmount: 2216500, fees: 155400, refundAdjustments: 0, variance: -3500, currency: 'INR', status: 'Variance Flagged', settlementDate: '2026-12-11' },
];

const RECONCILIATION: ReconciliationRecord[] = [
  { recordRef: 'REC-001', recordType: 'Gateway Batch', expectedValue: 18740000, actualValue: 18740000, difference: 0, currency: 'INR', relatedTransactionRef: 'TXN-7001', source: 'Razorpay Route', reconciliationStatus: 'Matched', date: '2026-12-11T06:00:00Z' },
  { recordRef: 'REC-002', recordType: 'Organizer Direct', expectedValue: 3610000, actualValue: 3610000, difference: 0, currency: 'INR', relatedTransactionRef: 'TXN-7005', source: 'Cashfree Direct', reconciliationStatus: 'Matched', date: '2026-12-11T06:00:00Z' },
  { recordRef: 'REC-003', recordType: 'Gateway Batch', expectedValue: 7420000, actualValue: 7416500, difference: -3500, currency: 'INR', relatedTransactionRef: 'TXN-7007', source: 'PayU Enterprise', reconciliationStatus: 'Variance', date: '2026-12-11T06:00:00Z' },
];

const PLATFORM_TEAM: PlatformTeamMemberRecord[] = [
  { teamRef: 'TM-001', fullName: 'Nikhil Verma', email: 'nikhil.verma@ticketwale.in', roleId: 'super_admin', roleLabel: 'Super Admin', scope: 'Global Platform', accountStatus: 'Active', lastLogin: '2026-12-11T11:55:00Z', createdDate: '2024-01-10', permissionSummary: 'Full platform control' },
  { teamRef: 'TM-002', fullName: 'Rhea Kapoor', email: 'rhea.kapoor@ticketwale.in', roleId: 'finance_ops', roleLabel: 'Finance Ops', scope: 'Finance & Payouts', accountStatus: 'Active', lastLogin: '2026-12-11T11:40:00Z', createdDate: '2024-03-18', permissionSummary: 'Payouts, refunds, reconciliation' },
  { teamRef: 'TM-003', fullName: 'Aditya Menon', email: 'aditya.menon@ticketwale.in', roleId: 'operations_admin', roleLabel: 'Operations Admin', scope: 'Events & Gates', accountStatus: 'Active', lastLogin: '2026-12-11T10:50:00Z', createdDate: '2024-05-22', permissionSummary: 'Events, inventory, gate ops' },
  { teamRef: 'TM-004', fullName: 'Tanvi Desai', email: 'tanvi.desai@ticketwale.in', roleId: 'support_agent', roleLabel: 'Support Agent', scope: 'Customer & Org Support', accountStatus: 'Active', lastLogin: '2026-12-11T11:30:00Z', createdDate: '2025-02-04', permissionSummary: 'Support tickets & masked bookings' },
  { teamRef: 'TM-005', fullName: 'Karan Mehta', email: 'karan.mehta@ticketwale.in', roleId: 'risk_analyst', roleLabel: 'Risk & Compliance Analyst', scope: 'Risk & KYC', accountStatus: 'Pending Invitation', lastLogin: null, createdDate: '2026-12-09', permissionSummary: 'Alerts & KYC review' },
];

const GATE_SCANS: GateScanRecord[] = [
  { scanRef: 'SCN-1001', ticketRefMasked: 'TW-SB-***210', bookingRef: 'TW-900142', eventTitle: 'Sunburn Arena: Martin Garrix', zoneName: 'VIP Lounge', gateName: 'Gate A — VIP', operatorName: 'Suresh Patil', result: 'valid', scanTimestamp: '2026-12-18T17:42:00Z' },
  { scanRef: 'SCN-1002', ticketRefMasked: 'TW-SR-***109', bookingRef: 'TW-900143', eventTitle: 'Samay Raina: Unfiltered Live', zoneName: 'Front Row', gateName: 'Main Foyer', operatorName: 'Kavitha Rao', result: 'valid', scanTimestamp: '2026-12-12T19:15:00Z' },
  { scanRef: 'SCN-1003', ticketRefMasked: 'TW-ZM-***301', bookingRef: 'TW-900148', eventTitle: 'Zomaland Food & Music Carnival', zoneName: 'VIP Food & Stage', gateName: 'Gate 2 — VIP', operatorName: 'Deepak Sharma', result: 'valid', scanTimestamp: '2026-12-14T13:05:00Z' },
  { scanRef: 'SCN-1004', ticketRefMasked: 'TW-ZM-***344', bookingRef: 'TW-900149', eventTitle: 'Zomaland Food & Music Carnival', zoneName: 'Carnival Day Pass', gateName: 'Gate 1 — General', operatorName: 'Deepak Sharma', result: 'used', scanTimestamp: '2026-12-14T13:22:00Z' },
  { scanRef: 'SCN-1005', ticketRefMasked: 'TW-DC-***024', bookingRef: 'TW-900146', eventTitle: 'Deccan Indie Sessions Vol. 4', zoneName: 'Arena Standing', gateName: 'North Gate', operatorName: 'Farhan Ali', result: 'valid', scanTimestamp: '2026-12-13T18:10:00Z' },
];

const GATE_STAFF: GateStaffRecord[] = [
  { staffRef: 'GS-001', name: 'Suresh Patil', email: 'suresh.p@gateops.in', phoneMasked: '+91 98***10293', assignedEvent: 'Sunburn Arena: Martin Garrix', assignedGate: 'Gate A — VIP', assignmentStatus: 'Assigned', checkInCount: 1240, lastActivity: '2026-12-11T11:58:00Z', accountStatus: 'Active' },
  { staffRef: 'GS-002', name: 'Kavitha Rao', email: 'kavitha.r@gateops.in', phoneMasked: '+91 97***33412', assignedEvent: 'Samay Raina: Unfiltered Live', assignedGate: 'Main Foyer', assignmentStatus: 'Assigned', checkInCount: 842, lastActivity: '2026-12-11T11:57:00Z', accountStatus: 'Active' },
  { staffRef: 'GS-003', name: 'Deepak Sharma', email: 'deepak.s@gateops.in', phoneMasked: '+91 99***77812', assignedEvent: 'Zomaland Food & Music Carnival', assignedGate: 'Gate 1 — General', assignmentStatus: 'Assigned', checkInCount: 2150, lastActivity: '2026-12-11T11:59:00Z', accountStatus: 'Active' },
  { staffRef: 'GS-004', name: 'Farhan Ali', email: 'farhan.a@gateops.in', phoneMasked: '+91 95***44109', assignedEvent: 'Deccan Indie Sessions Vol. 4', assignedGate: 'North Gate', assignmentStatus: 'Assigned', checkInCount: 510, lastActivity: '2026-12-11T11:10:00Z', accountStatus: 'Active' },
];

const ALERTS: AlertRecord[] = [
  { alertRef: 'ALT-001', title: 'PayU Enterprise batch variance (-₹3,500)', category: 'Financial', severity: 'Critical', relatedOrganization: 'Zomaland Events', relatedEvent: 'Zomaland Food & Music Carnival', relatedRecordRef: 'STL-003', firstDetected: '2026-12-11T06:05:00Z', lastDetected: '2026-12-11T06:05:00Z', assignedAdmin: 'Rhea Kapoor', status: 'Open', description: 'Reconciliation detected a ₹3,500 settlement delta on Zomaland Food & Music Carnival.' },
  { alertRef: 'ALT-002', title: 'Samay Raina: Front Row sold out (100%)', category: 'Inventory', severity: 'Warning', relatedOrganization: 'The Habitat Comedy', relatedEvent: 'Samay Raina: Unfiltered Live', relatedRecordRef: 'ZN-SR-FRT', firstDetected: '2026-12-11T09:12:00Z', lastDetected: '2026-12-11T09:12:00Z', assignedAdmin: 'Aditya Menon', status: 'Acknowledged', description: 'Front Row zone reached 100% capacity.' },
  { alertRef: 'ALT-003', title: 'Deccan Indie Collective KYC pending', category: 'Operations', severity: 'Warning', relatedOrganization: 'Deccan Indie Collective', relatedEvent: null, relatedRecordRef: 'ORG-DC-005', firstDetected: '2026-12-10T17:30:00Z', lastDetected: '2026-12-10T17:30:00Z', assignedAdmin: 'Nikhil Verma', status: 'Open', description: 'Organizer bank & GST verification is pending Super Admin sign-off.' },
  { alertRef: 'ALT-004', title: 'Duplicate scan spike at Zomaland Gate 1', category: 'Operations', severity: 'Info', relatedOrganization: 'Zomaland Events', relatedEvent: 'Zomaland Food & Music Carnival', relatedRecordRef: 'SCN-1004', firstDetected: '2026-12-10T14:20:00Z', lastDetected: '2026-12-10T14:20:00Z', assignedAdmin: 'Aditya Menon', status: 'Resolved', description: '14 duplicate QR scan attempts flagged in 30 minutes.' },
];

const SUPPORT_CONVERSATIONS: SupportConversationRecord[] = [
  { conversationRef: 'SUP-101', userName: 'Meera Krishnan', userType: 'Customer', contactMasked: '+91 94***88920', subject: 'Refund status for TW-900147', category: 'Refunds', priority: 'High', assignedAgent: 'Tanvi Desai', lastMessage: 'Your refund of ₹2,400 has been processed to your UPI ID.', lastUpdated: '2026-12-11T11:20:00Z', status: 'Open', linkedBookingRef: 'TW-900147', linkedEventTitle: 'Samay Raina: Unfiltered Live' },
  { conversationRef: 'SUP-102', userName: 'Spacebound Finance', userType: 'Organizer', contactMasked: 'finance@spacebound.in', subject: 'GST invoice mismatch on Batch W1', category: 'Settlements', priority: 'Urgent', assignedAgent: 'Rhea Kapoor', lastMessage: 'We are regenerating the revised GST credit note for Batch W1.', lastUpdated: '2026-12-11T10:45:00Z', status: 'Waiting Response', linkedEventTitle: 'Sunburn Arena: Martin Garrix' },
  { conversationRef: 'SUP-103', userName: 'Deccan Ops', userType: 'Organizer', contactMasked: 'hello@deccanindie.in', subject: 'Gate scanner offline at North Gate', category: 'Gate Ops', priority: 'Normal', assignedAgent: 'Aditya Menon', lastMessage: 'Device re-synced and online.', lastUpdated: '2026-12-11T09:30:00Z', status: 'Resolved', linkedEventTitle: 'Deccan Indie Sessions Vol. 4' },
];

const NOTIFICATIONS: NotificationRecord[] = [
  { notificationRef: 'NOT-001', recipientName: 'Spacebound Live', recipientContactMasked: 'finance@spacebound.in', recipientType: 'Organizer', category: 'Payment', channel: 'Email', subject: 'Payout UTR-20261209-991 settled (₹18,50,000)', createdDate: '2026-12-11T11:00:00Z', sentDate: '2026-12-11T11:00:05Z', deliveryStatus: 'Delivered', relatedRecordRef: 'PO-401' },
  { notificationRef: 'NOT-002', recipientName: 'Rhea Kapoor', recipientContactMasked: 'rhea.kapoor@ticketwale.in', recipientType: 'Team', category: 'System', channel: 'In-App', subject: 'PayU reconciliation variance (-₹3,500)', createdDate: '2026-12-11T06:05:00Z', sentDate: '2026-12-11T06:05:01Z', deliveryStatus: 'Delivered', relatedRecordRef: 'STL-003' },
  { notificationRef: 'NOT-003', recipientName: 'Meera Krishnan', recipientContactMasked: '+91 94***88920', recipientType: 'Customer', category: 'Refund', channel: 'SMS', subject: 'Refund of ₹2,400 completed for TW-900147', createdDate: '2026-12-07T14:00:00Z', sentDate: '2026-12-07T14:00:03Z', deliveryStatus: 'Delivered', relatedRecordRef: 'REF-301' },
];

const REPORTS: ReportHistoryRecord[] = [
  { reportRef: 'REP-001', reportName: 'Platform GMV & Commission Ledger — Dec W1', category: 'Financial', requestedBy: 'Rhea Kapoor', appliedFiltersSummary: 'All Orgs · Last 7D · INR', requestedTime: '2026-12-09T09:58:00Z', completedTime: '2026-12-09T10:00:00Z', status: 'Ready', format: 'CSV', expiration: '2026-12-16T10:00:00Z' },
  { reportRef: 'REP-002', reportName: 'Sunburn Arena Gate Check-in Audit', category: 'Operational', requestedBy: 'Aditya Menon', appliedFiltersSummary: 'EVT-SB-101 · All Gates', requestedTime: '2026-12-10T18:28:00Z', completedTime: '2026-12-10T18:30:00Z', status: 'Ready', format: 'XLSX', expiration: '2026-12-17T18:30:00Z' },
  { reportRef: 'REP-003', reportName: 'Organizer Payouts & TDS Summary', category: 'Financial', requestedBy: 'Nikhil Verma', appliedFiltersSummary: 'All Orgs · Dec 2026', requestedTime: '2026-12-11T08:43:00Z', completedTime: '2026-12-11T08:45:00Z', status: 'Ready', format: 'PDF', expiration: '2026-12-18T08:45:00Z' },
];

const ROLES: RoleDefinitionRecord[] = [
  { roleId: 'super_admin', roleName: 'Super Admin', description: 'Full platform control across organizations, finance, team, and system settings.', roleType: 'System', assignedMembers: 1, status: 'Active', lastUpdated: '2026-11-01T10:00:00Z', updatedBy: 'Nikhil Verma', permissions: { dashboard: ['view', 'export'], finance: ['view', 'create', 'edit', 'manage', 'reconcile', 'export'], organizations: ['view', 'create', 'edit', 'manage'] } },
  { roleId: 'finance_manager', roleName: 'Finance Manager', description: 'Manage payouts, settlements, refunds, commission rules, and reconciliation.', roleType: 'System', assignedMembers: 1, status: 'Active', lastUpdated: '2026-11-01T10:00:00Z', updatedBy: 'Nikhil Verma', permissions: { dashboard: ['view', 'export'], finance: ['view', 'edit', 'manage', 'reconcile', 'export'] } },
  { roleId: 'operations_manager', roleName: 'Operations Manager', description: 'Manage events, inventory, gate operations, and organizer onboarding.', roleType: 'System', assignedMembers: 1, status: 'Active', lastUpdated: '2026-11-01T10:00:00Z', updatedBy: 'Nikhil Verma', permissions: { dashboard: ['view'], events: ['view', 'edit', 'manage'], gates: ['view', 'edit'] } },
  { roleId: 'support_executive', roleName: 'Support Executive', description: 'Handle customer & organizer support tickets and view masked booking details.', roleType: 'System', assignedMembers: 1, status: 'Active', lastUpdated: '2026-11-01T10:00:00Z', updatedBy: 'Nikhil Verma', permissions: { support: ['view', 'create', 'edit'], orders: ['view'] } },
];

const ACTIVITY_FEED: ActivityFeedItem[] = [
  { id: 'ACT-1', type: 'booking_confirmed', summary: 'Aarav Sharma booked 2 VIP Early Bird tickets for Sunburn Arena', entityRef: 'TW-900142', actor: 'Aarav Sharma', timestamp: '2026-12-11T11:54:00Z' },
  { id: 'ACT-2', type: 'payout_completed', summary: '₹6,40,000 payout initiated for The Habitat Comedy', entityRef: 'PO-402', actor: 'Rhea Kapoor', timestamp: '2026-12-11T11:40:00Z' },
  { id: 'ACT-3', type: 'inventory_changed', summary: '1,240 verified check-ins completed at Sunburn Arena Gate A', entityRef: 'EVT-SB-101', actor: 'Suresh Patil', timestamp: '2026-12-11T11:32:00Z' },
  { id: 'ACT-4', type: 'refund_completed', summary: '₹2,400 refunded for TW-900147 (Samay Raina)', entityRef: 'REF-301', actor: 'Tanvi Desai', timestamp: '2026-12-11T10:55:00Z' },
  { id: 'ACT-5', type: 'admin_action', summary: '₹3,500 settlement variance flagged on Zomaland Food & Music Carnival', entityRef: 'STL-003', actor: 'System', timestamp: '2026-12-11T06:05:00Z' },
];

// ─── Dashboard Snapshot Builder ──────────────────────────────────────────────

export function buildLocalPreviewDashboardSnapshot(
  filters: DashboardFilterState,
  role: PlatformRole
): DashboardSnapshot {
  const canSeeMoney = canViewFinancialAmounts(role);
  const now = new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const filteredEvents = EVENTS.filter((e) => {
    if (filters.organizationId !== 'all' && e.organizerRef !== filters.organizationId) return false;
    if (filters.eventId !== 'all' && e.eventRef !== filters.eventId) return false;
    if (filters.collectionModel !== 'all' && e.collectionModel !== filters.collectionModel) return false;
    if (filters.country !== 'all' && e.country !== filters.country) return false;
    if (filters.state !== 'all' && e.state !== filters.state) return false;
    if (filters.city !== 'all' && e.city !== filters.city) return false;
    if (filters.eventCategory !== 'all' && !e.category.toLowerCase().includes(filters.eventCategory.toLowerCase())) return false;
    if (filters.eventStatus !== 'all' && e.status !== filters.eventStatus) return false;
    return true;
  });

  const filteredOrgs = ORGANIZATIONS.filter((o) => {
    if (filters.organizationId !== 'all' && o.orgRef !== filters.organizationId) return false;
    if (filters.collectionModel !== 'all' && o.collectionModel !== filters.collectionModel) return false;
    if (filters.country !== 'all' && o.country !== filters.country) return false;
    if (filters.state !== 'all' && o.state !== filters.state) return false;
    if (filters.city !== 'all' && o.city !== filters.city) return false;
    return true;
  });

  const filteredCustomers = CUSTOMERS.filter((c) => {
    if (filters.country !== 'all' && c.country !== filters.country) return false;
    if (filters.state !== 'all' && c.state !== filters.state) return false;
    if (filters.city !== 'all' && c.city !== filters.city) return false;
    return true;
  });

  const orgSummary = deriveOrganizationSummary(filteredOrgs);
  const custSummary = deriveCustomerSummary(filteredCustomers);

  const activeEvents = filteredEvents;
  const baseTotalGmv = EVENTS.reduce((s, e) => s + (e.gmv ?? 0), 0);
  const baseTotalSold = EVENTS.reduce((s, e) => s + e.sold, 0);

  const gmvTotal = activeEvents.reduce((s, e) => s + (e.gmv ?? 0), 0);
  const platformCash = activeEvents
    .filter((e) => e.collectionModel === 'platform')
    .reduce((s, e) => s + (e.gmv ?? 0), 0);
  const organizerValue = gmvTotal - platformCash;
  const commissionAssessed = Math.round(gmvTotal * 0.08);
  const commissionCollected = Math.round(platformCash * 0.08);
  const commissionReceivable = commissionAssessed - commissionCollected;
  const ticketsSold = activeEvents.reduce((s, e) => s + e.sold, 0);
  const activeEventsCount = activeEvents.filter((e) =>
    ['Published', 'Upcoming', 'Ongoing'].includes(e.status)
  ).length;
  const totalCapacity = activeEvents.reduce((s, e) => s + e.capacity, 0);
  const available = activeEvents.reduce((s, e) => s + e.available, 0);
  const reserved = activeEvents.reduce((s, e) => s + (e.reserved ?? 0), 0);
  const free = activeEvents.reduce((s, e) => s + (e.free ?? 0), 0);

  const isUnfilteredEvents = activeEvents.length === EVENTS.length;
  const confirmedBookings = isUnfilteredEvents
    ? 29480
    : baseTotalSold > 0
      ? Math.round(29480 * (ticketsSold / baseTotalSold))
      : 0;

  const formatMoney = (val: number, compact = false) =>
    formatCurrency(val, filters.currency, compact);

  const baseSeries: FinancialSeriesPoint[] = [
    { label: 'Mon', platformCollectedCash: 1950000, organizerCollectedValue: 1120000, gmv: 3070000, platformRevenue: 245600, bookings: 3080, ticketsSold: 3290 },
    { label: 'Tue', platformCollectedCash: 2250000, organizerCollectedValue: 1340000, gmv: 3590000, platformRevenue: 287200, bookings: 3600, ticketsSold: 3840 },
    { label: 'Wed', platformCollectedCash: 2620000, organizerCollectedValue: 1580000, gmv: 4200000, platformRevenue: 336000, bookings: 4210, ticketsSold: 4490 },
    { label: 'Thu', platformCollectedCash: 2830000, organizerCollectedValue: 1710000, gmv: 4540000, platformRevenue: 363200, bookings: 4550, ticketsSold: 4850 },
    { label: 'Fri', platformCollectedCash: 3300000, organizerCollectedValue: 2050000, gmv: 5350000, platformRevenue: 428000, bookings: 5360, ticketsSold: 5720 },
    { label: 'Sat', platformCollectedCash: 3740000, organizerCollectedValue: 2510000, gmv: 6250000, platformRevenue: 500000, bookings: 6160, ticketsSold: 6570 },
    { label: 'Sun', platformCollectedCash: 2050000, organizerCollectedValue: 1840000, gmv: 3890000, platformRevenue: 311200, bookings: 2520, ticketsSold: 2685 },
  ];

  const gmvScale = baseTotalGmv > 0 ? gmvTotal / baseTotalGmv : 0;
  const volScale = baseTotalSold > 0 ? ticketsSold / baseTotalSold : 0;

  const financialSeries: FinancialSeriesPoint[] =
    activeEvents.length === 0
      ? []
      : isUnfilteredEvents
        ? baseSeries
        : baseSeries.map((pt) => {
            const plat =
              filters.collectionModel === 'organizer'
                ? 0
                : Math.round(pt.platformCollectedCash * gmvScale);
            const org =
              filters.collectionModel === 'platform'
                ? 0
                : Math.round(pt.organizerCollectedValue * gmvScale);
            const gmv =
              filters.collectionModel === 'all'
                ? Math.round(pt.gmv * gmvScale)
                : plat + org;
            return {
              label: pt.label,
              platformCollectedCash: plat,
              organizerCollectedValue: org,
              gmv,
              platformRevenue: Math.round(gmv * 0.08),
              bookings: Math.round((pt.bookings ?? 0) * volScale),
              ticketsSold: Math.round((pt.ticketsSold ?? 0) * volScale),
            };
          });

  const bookingBreakdown: BookingStatusSlice[] = [
    { status: 'Confirmed', count: 29480, value: Math.round(gmvTotal * 0.91), tone: 'success' },
    { status: 'Pending Verification', count: 1120, value: Math.round(gmvTotal * 0.04), tone: 'warning' },
    { status: 'Refunded', count: 640, value: 216000, tone: 'danger' },
    { status: 'Cancelled', count: 485, value: 142000, tone: 'neutral' },
    { status: 'Failed', count: 310, value: 98000, tone: 'danger' },
  ];

  const inventorySummaries: InventoryEventSummary[] = activeEvents.map((e) => ({
    eventRef: e.eventRef,
    eventTitle: e.title,
    organizerName: e.organizerName,
    collectionModel: e.collectionModel,
    configSource: e.configSource,
    capacity: e.capacity,
    sold: e.sold,
    reserved: e.reserved ?? 0,
    available: e.available,
    free: e.free ?? 0,
    category: e.category,
    status: e.status,
    gmv: e.gmv ?? 0,
    eventDate: e.startDate,
    city: e.city,
    state: e.state,
    country: e.country,
  }));

  const organizationSummaries: OrganizationSummary[] = ORGANIZATIONS.map((o) => ({
    orgRef: o.orgRef,
    name: o.name,
    defaultModel: o.collectionModel,
    eventsCount: o.totalEvents,
    bookingsCount: o.totalBookings,
    ticketsSold: o.ticketsSold,
    gmv: o.gmv ?? 0,
    platformRevenueContribution: o.platformRevenue ?? 0,
    growthPct: 14.2,
    city: o.city,
    country: o.country,
  }));

  const maskedBookings: MaskedBookingRow[] = BOOKINGS.map((b) => ({
    bookingRef: b.bookingRef,
    customerMasked: `${b.customerName} (${b.customerContactMasked})`,
    eventTitle: b.eventTitle,
    ticketQty: b.ticketQuantity,
    bookingValue: b.grossAmount,
    currency: b.currency,
    paymentStatus: b.paymentStatus,
    collectionModel: b.collectionModel,
    timestamp: b.bookingDate,
  }));

  const maskedTransactions: MaskedTransactionRow[] = TRANSACTIONS.map((t) => ({
    txnRef: t.txnRef,
    bookingRef: t.bookingRef,
    collectionModel: t.collectionModel,
    provider: t.provider,
    amount: t.grossAmount,
    currency: t.currency,
    status: t.status,
    timestamp: t.date,
  }));

  const maskedRefunds: MaskedRefundRow[] = REFUNDS.filter(
    (r): r is RefundRecord & { status: 'Completed' | 'Pending Gateway' | 'Failed' } => r.status !== 'Requested'
  ).map((r) => ({
    refundRef: r.refundRef,
    bookingRef: r.bookingRef,
    customerMasked: r.customerMasked,
    amount: r.requestedAmount,
    currency: r.currency,
    status: r.status,
    timestamp: r.requestedDate,
  }));

  const maskedPayouts: MaskedPayoutRow[] = PAYOUTS.map((p) => ({
    payoutRef: p.payoutRef,
    organizerName: p.organizationName,
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    settlementDate: p.completedDate ?? p.initiatedDate,
  }));

  const alertItems: AlertItem[] = ALERTS.map((a) => ({
    id: a.alertRef,
    severity: a.severity === 'Critical' || a.severity === 'High' ? 'critical' : a.severity === 'Warning' ? 'warning' : 'info',
    title: a.title,
    description: a.description ?? '',
    status: a.status === 'Open' ? 'Open' : 'Investigating',
    detectedAt: a.lastDetected,
    relatedEntity: a.relatedOrganization ?? a.relatedEvent ?? 'Platform',
    destinationPath: '/alerts',
  }));

  return {
    lastUpdated: now,
    backendConnected: true,
    filterOptions: {
      organizations: ORGANIZATIONS.map((o) => ({ orgRef: o.orgRef, name: o.name })),
      events: EVENTS.map((e) => ({
        eventRef: e.eventRef,
        eventTitle: e.title,
        organizerName: e.organizerName,
        city: e.city,
        state: e.state,
        country: e.country,
      })),
      countries: ['India'],
      states: ['Maharashtra', 'Karnataka', 'Delhi', 'Goa', 'Telangana'],
      cities: ['Mumbai', 'Bengaluru', 'New Delhi', 'Pune', 'Goa', 'Hyderabad'],
    },
    executiveKpis: [
      {
        id: 'gmv',
        label: 'Gross Merchandise Value',
        metricSpecId: 'gmv',
        valueDisplay: canSeeMoney ? formatMoney(gmvTotal, true) : null,
        numericValue: canSeeMoney ? gmvTotal : null,
        percentDelta: filters.comparison === 'none' ? null : 14.8,
        trendDirection: 'up',
        status: canSeeMoney ? 'ready' : 'masked',
        unavailableReason: canSeeMoney ? undefined : 'Restricted to Executive & Finance roles',
        freshness: canSeeMoney ? 'Live preview' : 'Role restricted',
        drilldownPath: '/financial-management',
      },
      {
        id: 'total_bookings',
        label: 'Total Bookings',
        metricSpecId: 'total_bookings',
        valueDisplay: confirmedBookings.toLocaleString('en-IN'),
        numericValue: confirmedBookings,
        percentDelta: filters.comparison === 'none' ? null : 12.4,
        trendDirection: 'up',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/bookings',
      },
      {
        id: 'tickets_sold',
        label: 'Tickets Sold',
        metricSpecId: 'tickets_sold',
        valueDisplay: ticketsSold.toLocaleString('en-IN'),
        numericValue: ticketsSold,
        percentDelta: filters.comparison === 'none' ? null : 12.6,
        trendDirection: 'up',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/tickets',
      },
      {
        id: 'active_events',
        label: 'Active Events',
        metricSpecId: 'active_events',
        valueDisplay: activeEventsCount.toLocaleString('en-IN'),
        numericValue: activeEventsCount,
        percentDelta: null,
        comparisonLabel: `Across ${orgSummary.active} active organizers`,
        trendDirection: 'flat',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/events',
      },
      {
        id: 'total_organizations',
        label: 'Total Organizers',
        metricSpecId: 'total_organizations',
        valueDisplay: orgSummary.total.toLocaleString('en-IN'),
        numericValue: orgSummary.total,
        percentDelta: null,
        comparisonLabel: 'Registered organizer accounts',
        trendDirection: 'flat',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/organizations',
      },
      {
        id: 'active_organizations',
        label: 'Active Organizers',
        metricSpecId: 'active_organizations',
        valueDisplay: orgSummary.active.toLocaleString('en-IN'),
        numericValue: orgSummary.active,
        percentDelta: null,
        comparisonLabel: 'Active status with ≥1 event',
        trendDirection: 'flat',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/organizations',
      },
      {
        id: 'total_customers',
        label: 'Total Customers',
        metricSpecId: 'total_customers',
        valueDisplay: custSummary.total.toLocaleString('en-IN'),
        numericValue: custSummary.total,
        percentDelta: null,
        comparisonLabel: 'Distinct customer records',
        trendDirection: 'flat',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/customers',
      },
      {
        id: 'active_customers',
        label: 'Active Customers',
        metricSpecId: 'active_customers',
        valueDisplay: custSummary.activeCustomers.toLocaleString('en-IN'),
        numericValue: custSummary.activeCustomers,
        percentDelta: null,
        comparisonLabel: 'Active customer accounts',
        trendDirection: 'flat',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/customers',
      },
      {
        id: 'platform_revenue',
        label: 'Platform Revenue',
        metricSpecId: 'platform_revenue',
        valueDisplay: canSeeMoney ? formatMoney(commissionAssessed, true) : null,
        numericValue: canSeeMoney ? commissionAssessed : null,
        percentDelta: filters.comparison === 'none' ? null : 15.1,
        trendDirection: 'up',
        status: canSeeMoney ? 'ready' : 'masked',
        unavailableReason: canSeeMoney ? undefined : 'Restricted to Executive & Finance roles',
        freshness: canSeeMoney ? 'Live preview' : 'Role restricted',
        drilldownPath: '/financial-management',
      },
      {
        id: 'todays_checkins',
        label: "Today's Check-ins",
        metricSpecId: 'todays_checkins',
        valueDisplay: '14,182',
        numericValue: 14182,
        percentDelta: filters.comparison === 'none' ? null : 18.3,
        trendDirection: 'up',
        status: 'ready',
        freshness: 'Live preview',
        drilldownPath: '/gate-operations',
      },
    ],
    financialSeriesState:
      financialSeries.length === 0
        ? { status: 'empty', points: [], reason: 'No events or transactions match the active filter criteria.' }
        : { status: 'ready', points: financialSeries },
    hybridComparison: {
      status: 'ready',
      platformCollectionCount: activeEvents.filter((e) => e.collectionModel === 'platform').length,
      platformCollectedCash: platformCash,
      organizerCollectionCount: activeEvents.filter((e) => e.collectionModel === 'organizer').length,
      organizerCollectedValue: organizerValue,
      eventOverrideCount: activeEvents.filter((e) => e.configSource === 'event_override').length,
    },
    financialPosition: {
      status: 'ready',
      recognizedPlatformRevenue: canSeeMoney ? formatMoney(commissionAssessed) : '••••',
      commissionAssessed: canSeeMoney ? formatMoney(commissionAssessed) : '••••',
      commissionCollected: canSeeMoney ? formatMoney(commissionCollected) : '••••',
      commissionReceivable: canSeeMoney ? formatMoney(commissionReceivable) : '••••',
      organizerNetPayable: canSeeMoney ? formatMoney(705000) : '••••',
      outstandingSettlement: canSeeMoney ? formatMoney(705000) : '••••',
      completedRefunds: canSeeMoney ? formatMoney(216000) : '••••',
      pendingRefunds: canSeeMoney ? formatMoney(4450) : '••••',
      completedPayouts: canSeeMoney ? formatMoney(1850000) : '••••',
      pendingPayouts: canSeeMoney ? formatMoney(960000) : '••••',
      gatewayCharges: canSeeMoney ? formatMoney(374800) : '••••',
      taxesCollected: canSeeMoney ? formatMoney(439776) : '••••',
      discounts: canSeeMoney ? formatMoney(128500) : '••••',
      averageOrderValue: canSeeMoney ? formatMoney(3446) : '••••',
      paymentSuccessRate: '96.8%',
    },
    bookingStats: {
      status: 'ready',
      attempts: 32035,
      confirmed: 29480,
      pending: 1120,
      failed: 310,
      cancelled: 485,
      refunded: 640,
      partialRefunds: 42,
      conversionRate: '92.0%',
      abandonmentRate: '4.1%',
      ticketsPerBooking: '2.4',
      distribution: bookingBreakdown,
    },
      inventorySummary:
      activeEvents.length === 0
        ? {
            status: 'empty',
            reason: 'No events or ticket inventory records match active filters.',
            totalCapacity: 0,
            sold: 0,
            available: 0,
            reserved: 0,
            free: 0,
            utilizationPct: 0,
            sellThroughPct: 0,
            soldOutEventsCount: 0,
            lowInventoryEventsCount: 0,
            negativeInventoryCount: 0,
            events: [],
          }
        : {
            status: 'ready',
            totalCapacity,
            sold: ticketsSold,
            available,
            reserved,
            free,
            utilizationPct: Math.round(((ticketsSold + reserved + free) / Math.max(totalCapacity, 1)) * 1000) / 10,
            sellThroughPct: Math.round((ticketsSold / Math.max(totalCapacity, 1)) * 1000) / 10,
            soldOutEventsCount: activeEvents.filter((e) => e.available === 0).length,
            lowInventoryEventsCount: activeEvents.filter((e) => e.available > 0 && e.capacity > 0 && e.available / e.capacity <= 0.15).length,
            negativeInventoryCount: activeEvents.filter((e) => e.available < 0).length,
            events: inventorySummaries,
          },
    topOrganizations: { status: 'ready', rows: organizationSummaries },
    customerInsights: {
      status: 'ready',
      totalCustomers: custSummary.total,
      newCustomers: custSummary.newCustomersLast7d,
      firstTimeBuyers: custSummary.oneTimeBuyers,
      returningBuyers: custSummary.repeatBuyers,
      repeatRatePct: custSummary.repeatRatePct,
      ltvStatus: 'BUSINESS_DECISION_REQUIRED',
      activeRuleStatus: 'BUSINESS_DECISION_REQUIRED',
      topCities: [
        { city: 'Mumbai', bookings: 12450, gmv: 14000000 },
        { city: 'New Delhi', bookings: 9120, gmv: 7420000 },
        { city: 'Bengaluru', bookings: 5410, gmv: 4680000 },
      ],
    },
    gateOperations: {
      status: 'ready',
      todayCheckIns: 14182,
      totalCheckIns: 14182,
      checkInRatePct: 71.4,
      remainingEligible: 5680,
      scanOutcomes: { valid: 14182, usedDuplicate: 42, invalid: 11, wrongEvent: 4, expired: 2 },
    },
    tables: {
      recentBookings: { status: 'ready', rows: maskedBookings },
      recentTransactions: { status: 'ready', rows: maskedTransactions },
      recentRefunds: { status: 'ready', rows: maskedRefunds },
      recentPayouts: { status: 'ready', rows: maskedPayouts },
    },
    recentActivity: { status: 'ready', rows: ACTIVITY_FEED },
    alerts: { status: 'ready', rows: alertItems },
    systemHealth: { status: 'ready', monitored: true, message: 'All payment gateways and gate scanners operational.' },
  };
}

// ─── Endpoint Router for All 16 Super Admin Pages ────────────────────────────

export function getLocalPreviewResource<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined | null> = {}
): T | null {
  const cleanPath = path.split('?')[0].replace(/\/+$/, '');
  const totalGmv = EVENTS.reduce((s, e) => s + (e.gmv ?? 0), 0);
  const platformCash = EVENTS.filter((e) => e.collectionModel === 'platform').reduce((s, e) => s + (e.gmv ?? 0), 0);
  const organizerVal = totalGmv - platformCash;
  const commAssessed = Math.round(totalGmv * 0.08);
  const commCollected = Math.round(platformCash * 0.08);
  const commReceivable = commAssessed - commCollected;
  const totalSold = EVENTS.reduce((s, e) => s + e.sold, 0);
  const totalCap = EVENTS.reduce((s, e) => s + e.capacity, 0);
  const totalAvail = EVENTS.reduce((s, e) => s + e.available, 0);
  const totalReserved = EVENTS.reduce((s, e) => s + (e.reserved ?? 0), 0);
  const totalFree = EVENTS.reduce((s, e) => s + (e.free ?? 0), 0);

  const orgMatch = cleanPath.match(/^\/api\/super-admin\/organizations\/([^/]+)\/(events|team|bookings|activity)$/);
  if (orgMatch) {
    const [, orgId, sub] = orgMatch;
    if (sub === 'events') {
      return {
        items: EVENTS.filter((e) => e.organizerRef === orgId).map((e) => ({
          ...e,
          date: e.startDate.slice(0, 10),
        })),
      } as unknown as T;
    }
    if (sub === 'bookings') {
      const org = ORGANIZATIONS.find((o) => o.orgRef === orgId);
      return {
        items: BOOKINGS.filter((b) => (org ? b.organizerName === org.name : true)).map((b) => ({
          bookingRef: b.bookingRef,
          customerMasked: `${b.customerName} (${b.customerContactMasked})`,
          eventTitle: b.eventTitle,
          qty: b.ticketQuantity,
          amount: b.grossAmount,
          currency: b.currency,
          paymentStatus: b.paymentStatus,
          bookingStatus: b.bookingStatus,
          date: b.bookingDate.slice(0, 10),
        })),
      } as unknown as T;
    }
    if (sub === 'team') {
      const org = ORGANIZATIONS.find((o) => o.orgRef === orgId);
      const orgEvents = EVENTS.filter((e) => e.organizerRef === orgId);
      const orgEventTitles = new Set(orgEvents.map((e) => e.title));
      const matchingStaff = GATE_STAFF.filter((g) => orgEventTitles.has(g.assignedEvent));
      const members = [
        ...(org
          ? [
              {
                memberId: `${org.orgRef}-ADM-01`,
                name: org.contactPerson,
                role: 'Admin' as const,
                email: org.email,
                phoneMasked: org.phoneMasked,
                status: org.accountStatus,
                invitationStatus: 'Accepted' as const,
                scope: `All organization events (${org.totalEvents})`,
                assignedEvents: org.totalEvents,
                createdDate: org.registrationDate.slice(0, 10),
              },
              {
                memberId: `${org.orgRef}-SUB-02`,
                name: `${org.name.split(' ')[0]} Operations`,
                role: 'Sub Admin' as const,
                email: `ops@${org.email.split('@')[1] ?? 'organizer.in'}`,
                phoneMasked: org.phoneMasked,
                status: 'Active' as const,
                invitationStatus: 'Accepted' as const,
                scope: orgEvents[0] ? `${orgEvents[0].title} · Inventory & Bookings` : 'Event & Booking Operations',
                assignedEvents: Math.max(1, org.activeEvents),
                createdDate: org.effectiveFrom ?? org.registrationDate.slice(0, 10),
              },
            ]
          : []),
        ...matchingStaff.map((s) => ({
          memberId: s.staffRef,
          name: s.name,
          role: 'Gate Staff' as const,
          email: s.email,
          phoneMasked: s.phoneMasked,
          status: s.accountStatus,
          invitationStatus: s.accountStatus === 'Active' ? ('Accepted' as const) : ('Pending' as const),
          scope: `${s.assignedEvent} · ${s.assignedGate}`,
          assignedEvents: 1,
          createdDate: (s.lastActivity ?? '2026-12-01').slice(0, 10),
        })),
      ];
      return { items: members } as unknown as T;
    }
    if (sub === 'activity') {
      return {
        items: ACTIVITY_FEED.map((a) => ({
          id: a.id,
          title: a.summary,
          detail: a.entityRef,
          actor: a.actor,
          timestamp: a.timestamp,
        })),
      } as unknown as T;
    }
  }

  switch (cleanPath) {
    case '/api/super-admin/activity':
      return {
        summary: {
          totalToday: 148,
          bookingsToday: 82,
          paymentsCompletedToday: 76,
          newOrganizationsToday: 2,
          newEventsToday: 4,
          exceptionsToday: 3,
        },
        items: ACTIVITY_FEED.map((a, idx) => ({
          activityRef: a.id,
          title: a.summary,
          description: `${a.type.replace('_', ' ')} (${a.entityRef})`,
          category: idx === 0 ? 'Bookings' : idx === 1 ? 'Payouts' : idx === 2 ? 'Gate Operations' : idx === 3 ? 'Refunds' : 'Payments',
          actor: a.actor,
          organization: ORGANIZATIONS[idx % ORGANIZATIONS.length].name,
          event: EVENTS[idx % EVENTS.length].title,
          relatedRef: a.entityRef,
          severity: idx === 4 ? 'critical' : idx === 3 ? 'warning' : 'info',
          result: idx === 4 ? 'Investigating' : 'Completed',
          timestamp: a.timestamp,
          source: 'Platform Event Bus',
        })),
      } as unknown as T;

    case '/api/super-admin/alerts':
      return {
        summary: {
          critical: ALERTS.filter((a) => a.severity === 'Critical').length,
          high: ALERTS.filter((a) => a.severity === 'High').length,
          open: ALERTS.filter((a) => a.status === 'Open').length,
          acknowledged: ALERTS.filter((a) => a.status === 'Acknowledged').length,
          investigating: ALERTS.filter((a) => a.status === 'Investigating').length,
          resolved: ALERTS.filter((a) => a.status === 'Resolved').length,
          today: ALERTS.length,
        },
        items: ALERTS,
      } as unknown as T;

    case '/api/super-admin/organizations': {
      const orgSum = deriveOrganizationSummary(ORGANIZATIONS);
      return {
        summary: {
          total: orgSum.total,
          active: orgSum.active,
          withoutEvents: orgSum.withoutEvents,
          suspended: orgSum.suspended,
        },
        items: ORGANIZATIONS,
      } as unknown as T;
    }

    case '/api/super-admin/events':
      return {
        summary: {
          total: EVENTS.length,
          published: EVENTS.filter((e) => e.status === 'Published').length,
          draft: EVENTS.filter((e) => e.status === 'Draft').length,
          upcoming: EVENTS.filter((e) => e.status === 'Upcoming').length,
          ongoing: EVENTS.filter((e) => e.status === 'Ongoing').length,
          completed: EVENTS.filter((e) => e.status === 'Completed').length,
          cancelled: EVENTS.filter((e) => e.status === 'Cancelled').length,
        },
        items: EVENTS,
      } as unknown as T;

    case '/api/super-admin/customers': {
      const custSum = deriveCustomerSummary(CUSTOMERS);
      return {
        summary: {
          total: custSum.total,
          newCustomersLast7d: custSum.newCustomersLast7d,
          activeCustomers: custSum.activeCustomers,
          repeatRatePct: custSum.repeatRatePct,
        },
        items: CUSTOMERS,
      } as unknown as T;
    }

    case '/api/super-admin/bookings':
      return {
        summary: {
          total: 32035,
          confirmed: 29480,
          pending: 1120,
          failed: 310,
          cancelled: 485,
          refunded: 640,
          partiallyRefunded: 42,
          qualifyingValue: totalGmv,
        },
        items: BOOKINGS,
      } as unknown as T;

    case '/api/super-admin/tickets':
      return {
        summary: {
          capacity: totalCap,
          sold: totalSold,
          issued: totalSold,
          available: totalAvail,
          reserved: totalReserved,
          complimentary: totalFree,
          cancelled: 210,
          refunded: 145,
          utilizationPct: Math.round(((totalSold + totalReserved + totalFree) / Math.max(totalCap, 1)) * 1000) / 10,
          sellThroughPct: Math.round((totalSold / Math.max(totalCap, 1)) * 1000) / 10,
          soldOutEventsCount: EVENTS.filter((e) => e.available === 0).length,
          lowInventoryEventsCount: EVENTS.filter((e) => e.available > 0 && e.capacity > 0 && e.available / e.capacity <= 0.15).length,
        },
        eventSummaries: EVENTS.slice(0, 6).map((e) => ({
          eventRef: e.eventRef,
          eventTitle: e.title,
          capacity: e.capacity,
          sold: e.sold,
          available: e.available,
          free: e.free ?? 0,
        })),
        inventoryRows: ZONES.map((z, idx) => {
          const evt = EVENTS[idx % EVENTS.length];
          return {
            id: z.zoneId,
            eventTitle: evt.title,
            organizerName: evt.organizerName,
            zoneName: z.zoneName,
            categoryName: CATEGORIES[idx % CATEGORIES.length].categoryName,
            capacity: z.capacity,
            sold: z.sold,
            reserved: z.reserved,
            available: z.available,
            free: z.free,
            sellThroughPct: Number(((z.sold / Math.max(1, z.capacity)) * 100).toFixed(1)),
            status: z.status,
          };
        }),
        tickets: ISSUED_TICKETS,
        complimentaryAllocations: COMPLIMENTARY_ALLOCATIONS,
        alerts: [
          {
            id: 'INV-AL-01',
            severity: 'warning',
            title: 'Samay Raina Front Row sold out (100%)',
            eventTitle: 'Samay Raina: Unfiltered Live',
            detail: 'Front Row zone has 0 remaining seats; 16 held tickets remain in balcony.',
          },
          {
            id: 'INV-AL-02',
            severity: 'critical',
            title: 'Complimentary allocation review needed',
            eventTitle: 'Zomaland Food & Music Carnival',
            detail: '100 VIP complimentary passes issued; 10 pending return reconciliation.',
          },
        ],
      } as unknown as T;

    case '/api/super-admin/finance':
      return {
        overview: {
          gmv: totalGmv,
          platformCollectedCash: platformCash,
          organizerCollectedValue: organizerVal,
          platformRevenue: commAssessed,
          commissionAssessed: commAssessed,
          commissionCollected: commCollected,
          commissionReceivable: commReceivable,
          organizerNetPayable: 705000,
          outstandingSettlement: 705000,
          pendingRefunds: 4450,
          completedRefunds: 216000,
          pendingPayouts: 960000,
          completedPayouts: 1850000,
          averageOrderValue: 3446,
          paymentSuccessRatePct: 96.8,
          discounts: 128500,
          gatewayCharges: 374800,
          taxesCollected: 439776,
          platformCollectionCount: EVENTS.filter((e) => e.collectionModel === 'platform').length,
          organizerCollectionCount: EVENTS.filter((e) => e.collectionModel === 'organizer').length,
          eventOverrideCount: EVENTS.filter((e) => e.configSource === 'event_override').length,
          series: [
            { label: 'Mon', platformCollectedCash: 1950000, organizerCollectedValue: 1120000, gmv: 3070000, platformRevenue: 245600, bookings: 3080, ticketsSold: 3290 },
            { label: 'Tue', platformCollectedCash: 2250000, organizerCollectedValue: 1340000, gmv: 3590000, platformRevenue: 287200, bookings: 3600, ticketsSold: 3840 },
            { label: 'Wed', platformCollectedCash: 2620000, organizerCollectedValue: 1580000, gmv: 4200000, platformRevenue: 336000, bookings: 4210, ticketsSold: 4490 },
            { label: 'Thu', platformCollectedCash: 2830000, organizerCollectedValue: 1710000, gmv: 4540000, platformRevenue: 363200, bookings: 4550, ticketsSold: 4850 },
            { label: 'Fri', platformCollectedCash: 3300000, organizerCollectedValue: 2050000, gmv: 5350000, platformRevenue: 428000, bookings: 5360, ticketsSold: 5720 },
            { label: 'Sat', platformCollectedCash: 3740000, organizerCollectedValue: 2510000, gmv: 6250000, platformRevenue: 500000, bookings: 6160, ticketsSold: 6570 },
            { label: 'Sun', platformCollectedCash: 2050000, organizerCollectedValue: 1840000, gmv: 3890000, platformRevenue: 311200, bookings: 2520, ticketsSold: 2685 },
          ],
        },
        transactions: TRANSACTIONS,
        collectionModels: COLLECTION_MODELS,
        commissionRules: COMMISSION_RULES,
        balances: ORGANIZER_BALANCES,
        refunds: REFUNDS,
        payouts: PAYOUTS,
        settlements: SETTLEMENTS,
        reconciliation: RECONCILIATION,
        settings: {
          defaultCollectionModel: 'platform',
          settlementCycle: 'Weekly · T+3 business days',
          defaultCurrency: 'INR',
          lastUpdatedBy: 'Rhea Kapoor',
          effectiveFrom: '2026-10-01',
        },
      } as unknown as T;

    case '/api/super-admin/platform-team':
      return {
        summary: {
          total: PLATFORM_TEAM.length,
          active: PLATFORM_TEAM.filter((m) => m.accountStatus === 'Active').length,
          inactive: PLATFORM_TEAM.filter((m) => m.accountStatus === 'Inactive').length,
          pendingInvitations: PLATFORM_TEAM.filter((m) => m.accountStatus === 'Pending Invitation').length,
          administrators: 3,
          recentAccessChanges: 2,
        },
        items: PLATFORM_TEAM,
      } as unknown as T;

    case '/api/super-admin/gates':
      return {
        summary: {
          totalCheckIns: 14182,
          todayCheckIns: 14182,
          checkInRatePct: 71.4,
          remainingEligible: 5680,
          successfulScans: 14182,
          rejectedScans: 17,
          duplicateScans: 42,
          activeGateStaff: GATE_STAFF.length,
        },
        scanOutcomes: {
          valid: 14182,
          usedDuplicate: 42,
          invalid: 11,
          wrongEvent: 4,
          expired: 2,
        },
        eventCheckIns: EVENTS.slice(0, 4).map((e, i) => ({
          eventTitle: e.title,
          checkedIn: 4120 - i * 680,
          eligible: 5200 - i * 600,
        })),
        scans: GATE_SCANS,
        staff: GATE_STAFF,
      } as unknown as T;

    case '/api/super-admin/dashboard/health':
      return {
        monitored: true,
        message: 'All payment gateways and gate scanners operational.',
      } as unknown as T;

    case '/api/super-admin/support/conversations':
      return {
        summary: {
          total: SUPPORT_CONVERSATIONS.length,
          open: SUPPORT_CONVERSATIONS.filter((c) => c.status === 'Open').length,
          unassigned: SUPPORT_CONVERSATIONS.filter((c) => !c.assignedAgent).length,
          assignedToMe: 2,
          waitingResponse: SUPPORT_CONVERSATIONS.filter((c) => c.status === 'Waiting Response').length,
          resolved: SUPPORT_CONVERSATIONS.filter((c) => c.status === 'Resolved').length,
        },
        items: SUPPORT_CONVERSATIONS,
      } as unknown as T;

    case '/api/super-admin/notifications':
      return {
        summary: {
          total: 12840,
          sent: 12620,
          delivered: 12180,
          failed: 240,
          pending: 200,
          deliveryRatePct: 96.5,
        },
        items: NOTIFICATIONS,
      } as unknown as T;

    case '/api/super-admin/reports':
      return {
        items: REPORTS,
      } as unknown as T;

    case '/api/super-admin/roles':
      return {
        summary: {
          totalRoles: ROLES.length,
          activeRoles: ROLES.filter((r) => r.status === 'Active').length,
          platformMembers: PLATFORM_TEAM.length,
          customRoles: ROLES.filter((r) => r.roleType === 'Custom').length,
          recentChanges: 2,
        },
        items: ROLES,
      } as unknown as T;

    case '/api/super-admin/search': {
      const q = String(params.q ?? '').trim().toLowerCase();
      const all = [
        ...ORGANIZATIONS.map((o) => ({
          id: o.orgRef,
          category: 'Organizations',
          title: o.name,
          identifier: o.orgRef,
          meta: `${o.city} · ${o.accountStatus}`,
          path: `/organizations/${o.orgRef}`,
        })),
        ...EVENTS.map((e) => ({
          id: e.eventRef,
          category: 'Events',
          title: e.title,
          identifier: e.eventRef,
          meta: `${e.city} · ${e.status}`,
          path: `/events/${e.eventRef}`,
        })),
        ...BOOKINGS.map((b) => ({
          id: b.bookingRef,
          category: 'Bookings',
          title: b.customerName,
          identifier: b.bookingRef,
          meta: `${b.eventTitle} · ${b.paymentStatus}`,
          path: `/bookings/${b.bookingRef}`,
        })),
      ];
      return {
        items: q
          ? all.filter(
              (item) =>
                item.title.toLowerCase().includes(q) ||
                item.identifier.toLowerCase().includes(q) ||
                item.meta.toLowerCase().includes(q)
            )
          : all,
      } as unknown as T;
    }

    default: {
      if (cleanPath.startsWith('/api/super-admin/analytics')) {
        const sectionName = cleanPath.replace('/api/super-admin/analytics/', '').replace('/api/super-admin/analytics', '') || 'business';
        const sortedEvents = [...EVENTS].sort((a, b) => b.sold - a.sold).slice(0, 5);
        const maxSold = Math.max(...sortedEvents.map((e) => e.sold), 1);
        const eventBars = sortedEvents.map((e) => ({
          label: e.title,
          value: e.sold,
          max: maxSold,
          displayValue: `${e.sold.toLocaleString('en-IN')} tickets (${e.sellThroughPct ?? 0}%)`,
        }));
        const orgBars = ORGANIZATIONS.map((o) => ({
          label: o.name,
          value: o.gmv ?? 0,
          max: 14850000,
          displayValue: `₹${((o.gmv ?? 0) / 100000).toFixed(1)}L`,
        }));
        const gateBars = EVENTS.slice(0, 4).map((e, i) => ({
          label: e.title,
          value: 4120 - i * 680,
          max: 5200 - i * 600,
          displayValue: `${(4120 - i * 680).toLocaleString('en-IN')} / ${(5200 - i * 600).toLocaleString('en-IN')}`,
        }));
        const topCities = [
          { city: 'Mumbai', bookings: 12450, gmv: 14000000 },
          { city: 'New Delhi', bookings: 9120, gmv: 7420000 },
          { city: 'Bengaluru', bookings: 5410, gmv: 4680000 },
        ];
        const cityBars = topCities.map((c) => ({
          label: c.city,
          value: c.bookings,
          max: 12450,
          displayValue: `${c.bookings.toLocaleString('en-IN')} bookings`,
        }));

        const rankedSeries =
          sectionName === 'events'
            ? eventBars
            : sectionName === 'gates'
              ? gateBars
              : sectionName === 'customers'
                ? cityBars
                : orgBars;

        return {
          metrics: {
            gmv: totalGmv,
            platformCollection: platformCash,
            organizerCollection: organizerVal,
            platformRevenue: commAssessed,
            commissionAssessed: commAssessed,
            commissionCollected: commCollected,
            commissionReceivable: commReceivable,
            bookingGrowthPct: 14.8,
            ticketSales: totalSold,
            organizationGrowthPct: 18.2,
            customerGrowthPct: 12.6,
            confirmed: 29480,
            failed: 310,
            pending: 1120,
            aov: 3446,
            conversionRate: 92.0,
            paymentSuccessRate: 96.8,
            totalEvents: EVENTS.length,
            publishedEvents: EVENTS.filter((e) => e.status === 'Published' || e.status === 'Ongoing').length,
            upcomingEvents: EVENTS.filter((e) => e.status === 'Upcoming').length,
            soldOutEvents: 1,
            avgSellThrough: Number(((totalSold / Math.max(1, totalCap)) * 100).toFixed(1)),
            capacityUtilization: Number((((totalSold + totalReserved + totalFree) / Math.max(1, totalCap)) * 100).toFixed(1)),
            totalOrganizations: ORGANIZATIONS.length,
            activeOrganizations: ORGANIZATIONS.filter((o) => o.accountStatus === 'Active').length,
            newOrganizations: 1,
            orgsWithEvents: ORGANIZATIONS.length,
            avgEventsPerOrg: Number((EVENTS.length / ORGANIZATIONS.length).toFixed(1)),
            totalCustomers: deriveCustomerSummary(CUSTOMERS).total,
            newCustomers: deriveCustomerSummary(CUSTOMERS).newCustomersLast7d,
            activeCustomers: deriveCustomerSummary(CUSTOMERS).activeCustomers,
            firstTimeBuyers: deriveCustomerSummary(CUSTOMERS).oneTimeBuyers,
            returningBuyers: deriveCustomerSummary(CUSTOMERS).repeatBuyers,
            repeatRate: deriveCustomerSummary(CUSTOMERS).repeatRatePct,
            totalCheckIns: 14182,
            checkInRate: 71.4,
            remainingAttendees: 5680,
            successfulScans: 14182,
            rejectedScans: 17,
          },
          financialSeries: [
            { label: 'W1', gmv: 6420000, platformCollectedCash: 3980000, organizerCollectedValue: 2440000, platformRevenue: 513600, bookings: 6120, ticketsSold: 6530 },
            { label: 'W2', gmv: 7180000, platformCollectedCash: 4450000, organizerCollectedValue: 2730000, platformRevenue: 574400, bookings: 6850, ticketsSold: 7310 },
            { label: 'W3', gmv: 8110000, platformCollectedCash: 5020000, organizerCollectedValue: 3090000, platformRevenue: 648800, bookings: 7740, ticketsSold: 8255 },
            { label: 'W4', gmv: 9180000, platformCollectedCash: 5690000, organizerCollectedValue: 3490000, platformRevenue: 734400, bookings: 8770, ticketsSold: 9350 },
          ],
          rankedSeries,
          bookingStats: {
            attempts: 32035,
            confirmed: 29480,
            partialRefunds: 42,
            conversionRate: '92.0%',
            abandonmentRate: '4.1%',
            ticketsPerBooking: '2.4',
            distribution: [
              { status: 'Confirmed', count: 29480, value: Math.round(totalGmv * 0.91), tone: 'success' },
              { status: 'Pending Verification', count: 1120, value: Math.round(totalGmv * 0.04), tone: 'warning' },
              { status: 'Refunded', count: 640, value: 216000, tone: 'danger' },
              { status: 'Cancelled', count: 485, value: 142000, tone: 'neutral' },
              { status: 'Failed', count: 310, value: 98000, tone: 'danger' },
            ],
          },
          topCities,
        } as unknown as T;
      }
      return null;
    }
  }
}
