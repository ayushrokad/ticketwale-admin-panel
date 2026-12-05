import type { CurrencyCode, FinancialSeriesPoint } from '../types/dashboard';
import type {
  AlertRecord,
  BookingOrderRecord,
  ComplimentaryAllocationRecord,
  CustomerRecord,
  EventRecord,
  FinanceTransactionRecord,
  GateScanRecord,
  GateStaffRecord,
  IssuedTicketRecord,
  NotificationRecord,
  OrganizationRecord,
  PayoutRecord,
  PlatformTeamMemberRecord,
  RefundRecord,
  SupportConversationRecord,
} from '../types/entities';
import { aggregateSingleCurrencyAmounts, isValidIsoLikeDate } from './dataQualityAudit';

export const APP_TIMEZONE = 'Asia/Kolkata';

function toCalendarDayMs(dateInput: Date | string, timeZone = APP_TIMEZONE): number | null {
  const d = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(d);
  const year = Number(parts.find((p) => p.type === 'year')?.value);
  const month = Number(parts.find((p) => p.type === 'month')?.value);
  const day = Number(parts.find((p) => p.type === 'day')?.value);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) return null;
  return Date.UTC(year, month - 1, day);
}

export function isWithinLastCalendarDays(
  isoDate: string,
  days: number,
  timeZone = APP_TIMEZONE,
  referenceDate: Date = new Date()
): boolean {
  if (!isValidIsoLikeDate(isoDate)) return false;
  const targetMs = toCalendarDayMs(isoDate, timeZone);
  const todayMs = toCalendarDayMs(referenceDate, timeZone);
  if (targetMs === null || todayMs === null) return false;
  const diffDays = Math.round((todayMs - targetMs) / 86_400_000);
  return diffDays >= 0 && diffDays < days;
}

export function deriveOrganizationSummary(items: OrganizationRecord[]) {
  const seen = new Set<string>();
  const uniqueOrgs: OrganizationRecord[] = [];
  for (const org of items) {
    if (seen.has(org.orgRef)) continue;
    seen.add(org.orgRef);
    uniqueOrgs.push(org);
  }

  let active = 0;
  let suspended = 0;
  let withoutEvents = 0;

  for (const org of uniqueOrgs) {
    // Mutually exclusive partitioning so organizers are never double-counted across categories
    if (org.accountStatus === 'Suspended') {
      suspended += 1;
    } else if (org.totalEvents <= 0) {
      withoutEvents += 1;
    } else if (org.accountStatus === 'Active') {
      active += 1;
    }
  }

  return {
    total: uniqueOrgs.length,
    active,
    suspended,
    withoutEvents,
  };
}

export function deriveEventSummary(items: EventRecord[]) {
  let published = 0;
  let draft = 0;
  let upcoming = 0;
  let ongoing = 0;
  let completed = 0;
  let cancelled = 0;

  for (const ev of items) {
    if (ev.status === 'Published') published += 1;
    else if (ev.status === 'Draft') draft += 1;
    else if (ev.status === 'Upcoming') upcoming += 1;
    else if (ev.status === 'Ongoing') ongoing += 1;
    else if (ev.status === 'Completed') completed += 1;
    else if (ev.status === 'Cancelled') cancelled += 1;
  }

  return {
    total: items.length,
    published,
    draft,
    upcoming,
    ongoing,
    completed,
    cancelled,
  };
}

export function deriveCustomerSummary(
  items: CustomerRecord[],
  referenceDate: Date = new Date()
) {
  const seen = new Set<string>();
  const uniqueCustomers: CustomerRecord[] = [];
  for (const cust of items) {
    if (seen.has(cust.customerRef)) continue;
    seen.add(cust.customerRef);
    uniqueCustomers.push(cust);
  }

  let newCustomersLast7d = 0;
  let activeCustomers = 0;
  let oneTimeBuyers = 0;
  let repeatBuyers = 0;

  for (const cust of uniqueCustomers) {
    if (cust.accountStatus === 'Active') activeCustomers += 1;
    if (isWithinLastCalendarDays(cust.registrationDate, 7, APP_TIMEZONE, referenceDate)) {
      newCustomersLast7d += 1;
    }
    // Mutually exclusive booking count classification (cannot count a customer in both buckets)
    if (cust.totalBookings > 1) {
      repeatBuyers += 1;
    } else if (cust.totalBookings === 1) {
      oneTimeBuyers += 1;
    }
  }

  const buyersWithQualifyingBookings = oneTimeBuyers + repeatBuyers;
  const repeatRatePct =
    buyersWithQualifyingBookings > 0
      ? Number(((repeatBuyers / buyersWithQualifyingBookings) * 100).toFixed(1))
      : null;

  return {
    total: uniqueCustomers.length,
    newCustomersLast7d,
    activeCustomers,
    oneTimeBuyers,
    repeatBuyers,
    buyersWithQualifyingBookings,
    repeatRatePct,
  };
}

export function deriveBookingSummary(items: BookingOrderRecord[], targetCurrency?: CurrencyCode) {
  let confirmed = 0;
  let pending = 0;
  let failed = 0;
  let cancelled = 0;
  let refunded = 0;
  let partiallyRefunded = 0;
  const qualifyingBookings: BookingOrderRecord[] = [];

  for (const bk of items) {
    if (bk.bookingStatus === 'Confirmed') confirmed += 1;
    else if (bk.bookingStatus === 'Pending') pending += 1;
    else if (bk.bookingStatus === 'Failed') failed += 1;
    else if (bk.bookingStatus === 'Cancelled') cancelled += 1;
    else if (bk.bookingStatus === 'Refunded') refunded += 1;
    else if (bk.bookingStatus === 'Partially Refunded') partiallyRefunded += 1;

    if (bk.bookingStatus === 'Confirmed' && bk.paymentStatus === 'Verified Paid') {
      qualifyingBookings.push(bk);
    }
  }

  const moneyAgg = aggregateSingleCurrencyAmounts(
    qualifyingBookings,
    (b) => b.qualifyingValue ?? b.grossAmount,
    (b) => b.currency,
    targetCurrency
  );

  return {
    total: items.length,
    confirmed,
    pending,
    failed,
    cancelled,
    refunded,
    partiallyRefunded,
    qualifyingValue: moneyAgg.amount,
    mixedCurrencies: moneyAgg.mixedCurrencies,
  };
}

export function deriveTicketsInventorySummary(input: {
  inventoryRows: Array<{
    capacity: number;
    sold: number;
    reserved: number;
    available: number;
  }>;
  tickets: IssuedTicketRecord[];
  complimentaryAllocations: ComplimentaryAllocationRecord[];
}) {
  const { inventoryRows, tickets, complimentaryAllocations } = input;
  const hasInventory = inventoryRows.length > 0;
  const hasTickets = tickets.length > 0;
  const hasComp = complimentaryAllocations.length > 0;

  return {
    capacity: hasInventory ? inventoryRows.reduce((s, r) => s + r.capacity, 0) : null,
    sold: hasInventory ? inventoryRows.reduce((s, r) => s + r.sold, 0) : null,
    issued: hasTickets ? tickets.length : null,
    available: hasInventory ? inventoryRows.reduce((s, r) => s + r.available, 0) : null,
    reserved: hasInventory ? inventoryRows.reduce((s, r) => s + r.reserved, 0) : null,
    complimentary: hasComp
      ? complimentaryAllocations.reduce((s, c) => s + c.remainingBalance, 0)
      : null,
    cancelled: hasTickets ? tickets.filter((t) => t.ticketStatus === 'Cancelled').length : null,
    refunded: hasTickets ? tickets.filter((t) => t.ticketStatus === 'Refunded').length : null,
  };
}

export function deriveGateOpsSummary(input: {
  scans: GateScanRecord[];
  eventCheckIns: Array<{ checkedIn: number; eligible: number }>;
  staff: GateStaffRecord[];
}) {
  const { scans, eventCheckIns, staff } = input;
  const hasScans = scans.length > 0;
  const hasEventCheckIns = eventCheckIns.length > 0;
  const hasStaff = staff.length > 0;

  const validScans = hasScans ? scans.filter((s) => s.result === 'valid').length : null;
  const duplicateScans = hasScans ? scans.filter((s) => s.result === 'used').length : null;
  const rejectedScans = hasScans
    ? scans.filter((s) => s.result !== 'valid' && s.result !== 'used').length
    : null;

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const todayValid = hasScans
    ? scans.filter((s) => s.result === 'valid' && s.scanTimestamp.startsWith(todayPrefix)).length
    : null;

  const eventCheckedTotal = hasEventCheckIns
    ? eventCheckIns.reduce((s, e) => s + e.checkedIn, 0)
    : null;
  const eventEligibleTotal = hasEventCheckIns
    ? eventCheckIns.reduce((s, e) => s + e.eligible, 0)
    : null;

  const totalCheckIns = eventCheckedTotal ?? validScans;
  const remainingEligible =
    eventEligibleTotal !== null && eventCheckedTotal !== null
      ? Math.max(0, eventEligibleTotal - eventCheckedTotal)
      : null;
  const checkInRatePct =
    eventEligibleTotal !== null && eventEligibleTotal > 0 && eventCheckedTotal !== null
      ? Number(((eventCheckedTotal / eventEligibleTotal) * 100).toFixed(1))
      : null;

  return {
    totalCheckIns,
    todayCheckIns: todayValid,
    checkInRatePct,
    remainingEligible,
    successfulScans: validScans,
    rejectedScans,
    duplicateScans,
    activeGateStaff: hasStaff ? staff.filter((m) => m.accountStatus === 'Active').length : null,
  };
}

export function deriveAlertsSummary(items: AlertRecord[]) {
  const todayPrefix = new Date().toISOString().slice(0, 10);
  return {
    critical: items.filter((a) => a.severity === 'Critical').length,
    high: items.filter((a) => a.severity === 'High').length,
    open: items.filter((a) => a.status === 'Open').length,
    acknowledged: items.filter((a) => a.status === 'Acknowledged').length,
    investigating: items.filter((a) => a.status === 'Investigating').length,
    resolved: items.filter((a) => a.status === 'Resolved').length,
    today: items.filter((a) => a.firstDetected.startsWith(todayPrefix)).length,
  };
}

export function deriveLiveActivitySummary(
  items: Array<{ category: string; severity: 'info' | 'warning' | 'critical'; timestamp: string }>
) {
  return {
    totalToday: items.length,
    bookingsToday: items.filter((a) => a.category === 'Bookings').length,
    paymentsCompletedToday: items.filter((a) => a.category === 'Payments').length,
    newOrganizationsToday: items.filter((a) => a.category === 'Organizations').length,
    newEventsToday: items.filter((a) => a.category === 'Events').length,
    exceptionsToday: items.filter((a) => a.severity === 'critical' || a.severity === 'warning').length,
  };
}

export function deriveNotificationsSummary(items: NotificationRecord[]) {
  const sent = items.filter((n) => n.deliveryStatus === 'Sent').length;
  const delivered = items.filter((n) => n.deliveryStatus === 'Delivered').length;
  const failed = items.filter((n) => n.deliveryStatus === 'Failed').length;
  const pending = items.filter((n) => n.deliveryStatus === 'Pending').length;
  const dispatched = sent + delivered + failed;

  return {
    total: items.length,
    sent,
    delivered,
    failed,
    pending,
    deliveryRatePct: dispatched > 0 ? Number(((delivered / dispatched) * 100).toFixed(1)) : items.length > 0 ? 0 : null,
  };
}

export function derivePlatformTeamSummary(items: PlatformTeamMemberRecord[]) {
  return {
    total: items.length,
    active: items.filter((m) => m.accountStatus === 'Active').length,
    inactive: items.filter((m) => m.accountStatus === 'Inactive').length,
    pendingInvitations: items.filter((m) => m.accountStatus === 'Pending Invitation').length,
    administrators: items.filter((m) => /admin/i.test(m.roleLabel)).length,
  };
}

export function deriveSupportSummary(items: SupportConversationRecord[]) {
  return {
    total: items.length,
    open: items.filter((c) => c.status === 'Open').length,
    unassigned: items.filter((c) => c.status === 'Unassigned' || !c.assignedAgent).length,
    waitingResponse: items.filter((c) => c.status === 'Waiting Response').length,
    resolved: items.filter((c) => c.status === 'Resolved').length,
  };
}

function toBucketKey(dateStr: string, granularity: 'daily' | 'weekly' | 'monthly'): string {
  const isoDay = dateStr.slice(0, 10);
  if (granularity === 'monthly') return isoDay.slice(0, 7);
  if (granularity === 'weekly') {
    const parsed = Date.parse(isoDay);
    if (!Number.isFinite(parsed)) return isoDay;
    const d = new Date(parsed);
    const day = d.getUTCDay();
    const diff = d.getUTCDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), diff));
    return monday.toISOString().slice(0, 10);
  }
  return isoDay;
}

export function bucketFinancialSeries<T>(
  records: T[],
  granularity: 'daily' | 'weekly' | 'monthly',
  getDate: (row: T) => string,
  getAmount: (row: T) => number | null | undefined,
  getModel: (row: T) => 'platform' | 'organizer',
  getCurrency: (row: T) => CurrencyCode,
  targetCurrency?: CurrencyCode,
  getTickets?: (row: T) => number | null | undefined
): FinancialSeriesPoint[] {
  const grouped = new Map<string, FinancialSeriesPoint>();

  for (const row of records) {
    if (targetCurrency && getCurrency(row) !== targetCurrency) continue;
    const amt = getAmount(row);
    const rawDate = getDate(row);
    if (amt === null || amt === undefined || !Number.isFinite(amt) || !isValidIsoLikeDate(rawDate)) {
      continue;
    }
    const label = toBucketKey(rawDate, granularity);
    const tix = getTickets ? getTickets(row) : undefined;
    const entry = grouped.get(label) ?? {
      label,
      gmv: 0,
      platformCollectedCash: 0,
      organizerCollectedValue: 0,
      platformRevenue: null,
      bookings: 0,
      ticketsSold: getTickets ? 0 : undefined,
    };
    entry.gmv = Number((entry.gmv + amt).toFixed(2));
    entry.bookings = (entry.bookings ?? 0) + 1;
    if (getTickets && tix !== null && tix !== undefined && Number.isFinite(tix)) {
      entry.ticketsSold = (entry.ticketsSold ?? 0) + tix;
    }
    if (getModel(row) === 'platform') {
      entry.platformCollectedCash = Number((entry.platformCollectedCash + amt).toFixed(2));
    } else {
      entry.organizerCollectedValue = Number((entry.organizerCollectedValue + amt).toFixed(2));
    }
    grouped.set(label, entry);
  }

  return Array.from(grouped.values()).sort((a, b) => a.label.localeCompare(b.label));
}

export function deriveFinanceOverview(input: {
  transactions: FinanceTransactionRecord[];
  refunds: RefundRecord[];
  payouts: PayoutRecord[];
  currency: CurrencyCode;
}) {
  const verifiedTxns = input.transactions.filter((t) => t.status === 'Verified Captured');
  const gmvAgg = aggregateSingleCurrencyAmounts(
    verifiedTxns,
    (t) => t.grossAmount,
    (t) => t.currency,
    input.currency
  );
  const platAgg = aggregateSingleCurrencyAmounts(
    verifiedTxns.filter((t) => t.collectionModel === 'platform'),
    (t) => t.grossAmount,
    (t) => t.currency,
    input.currency
  );
  const orgAgg = aggregateSingleCurrencyAmounts(
    verifiedTxns.filter((t) => t.collectionModel === 'organizer'),
    (t) => t.grossAmount,
    (t) => t.currency,
    input.currency
  );

  const compRefunds = input.refunds.filter((r) => r.status === 'Completed');
  const pendRefunds = input.refunds.filter(
    (r) => r.status === 'Requested' || r.status === 'Pending Gateway'
  );
  const compPayouts = input.payouts.filter((p) => p.status === 'Completed');
  const pendPayouts = input.payouts.filter((p) => p.status === 'Pending');

  const compRefAgg = aggregateSingleCurrencyAmounts(
    compRefunds,
    (r) => r.completedAmount ?? r.approvedAmount ?? r.requestedAmount,
    (r) => r.currency,
    input.currency
  );
  const pendRefAgg = aggregateSingleCurrencyAmounts(
    pendRefunds,
    (r) => r.requestedAmount,
    (r) => r.currency,
    input.currency
  );
  const compPayAgg = aggregateSingleCurrencyAmounts(
    compPayouts,
    (p) => p.amount,
    (p) => p.currency,
    input.currency
  );
  const pendPayAgg = aggregateSingleCurrencyAmounts(
    pendPayouts,
    (p) => p.amount,
    (p) => p.currency,
    input.currency
  );

  return {
    gmv: input.transactions.length > 0 ? gmvAgg.amount : null,
    platformCollectedCash: input.transactions.length > 0 ? platAgg.amount : null,
    organizerCollectedValue: input.transactions.length > 0 ? orgAgg.amount : null,
    completedRefunds: input.refunds.length > 0 ? compRefAgg.amount : null,
    pendingRefunds: input.refunds.length > 0 ? pendRefAgg.amount : null,
    completedPayouts: input.payouts.length > 0 ? compPayAgg.amount : null,
    pendingPayouts: input.payouts.length > 0 ? pendPayAgg.amount : null,
    series: bucketFinancialSeries(
      verifiedTxns,
      'daily',
      (t) => t.date,
      (t) => t.grossAmount,
      (t) => t.collectionModel,
      (t) => t.currency,
      input.currency
    ),
  };
}
