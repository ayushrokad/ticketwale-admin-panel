import type { CurrencyCode } from '../types/dashboard';
import type {
  BookingOrderRecord,
  EventRecord,
  FinanceTransactionRecord,
  OrganizationRecord,
  RefundRecord,
} from '../types/entities';

export interface DataQualityIssue {
  id: string;
  severity: 'warning' | 'critical';
  domain: string;
  message: string;
}

export interface MonetaryAggregationResult {
  amount: number | null;
  mixedCurrencies: boolean;
  currenciesPresent: CurrencyCode[];
  includedCount: number;
}

/**
 * Safely sums monetary values only when all qualifying records share one currency
 * (or when restricted to `targetCurrency`). Never blends currencies without FX.
 */
export function aggregateSingleCurrencyAmounts<T>(
  records: T[],
  getAmount: (row: T) => number | null | undefined,
  getCurrency: (row: T) => CurrencyCode,
  targetCurrency?: CurrencyCode
): MonetaryAggregationResult {
  const scoped = targetCurrency
    ? records.filter((r) => getCurrency(r) === targetCurrency)
    : records;

  const currencies = Array.from(new Set(scoped.map(getCurrency)));
  if (currencies.length > 1) {
    return {
      amount: null,
      mixedCurrencies: true,
      currenciesPresent: currencies,
      includedCount: scoped.length,
    };
  }

  let total = 0;
  let count = 0;
  for (const row of scoped) {
    const val = getAmount(row);
    if (val !== null && val !== undefined && Number.isFinite(val)) {
      total += val;
      count += 1;
    }
  }

  return {
    amount: Number(total.toFixed(2)),
    mixedCurrencies: false,
    currenciesPresent: currencies,
    includedCount: count,
  };
}

export function isValidIsoLikeDate(dateStr: string | null | undefined): boolean {
  if (!dateStr || !dateStr.trim()) return false;
  const t = Date.parse(dateStr);
  return Number.isFinite(t);
}

/**
 * Audits cross-entity relationships and arithmetic invariants across fetched records
 * without mutating or inventing values.
 */
export function auditDatasetRelationships(input: {
  organizations?: OrganizationRecord[];
  events?: EventRecord[];
  bookings?: BookingOrderRecord[];
  transactions?: FinanceTransactionRecord[];
  refunds?: RefundRecord[];
}): DataQualityIssue[] {
  const issues: DataQualityIssue[] = [];

  const orgRefs = new Set((input.organizations ?? []).map((o) => o.orgRef));
  const eventRefs = new Set((input.events ?? []).map((e) => e.eventRef));
  const bookingRefs = new Set((input.bookings ?? []).map((b) => b.bookingRef));

  // Duplicate ID checks
  const seenBookings = new Set<string>();
  for (const b of input.bookings ?? []) {
    if (seenBookings.has(b.bookingRef)) {
      issues.push({
        id: `dup-bk-${b.bookingRef}`,
        severity: 'critical',
        domain: 'Bookings',
        message: `Duplicate booking reference ${b.bookingRef} detected in source response.`,
      });
    }
    seenBookings.add(b.bookingRef);

    if (b.bookingStatus === 'Confirmed' && b.paymentStatus !== 'Verified Paid') {
      issues.push({
        id: `pay-mismatch-${b.bookingRef}`,
        severity: 'warning',
        domain: 'Bookings',
        message: `Booking ${b.bookingRef} is Confirmed with unverified payment status (${b.paymentStatus}).`,
      });
    }

    if (eventRefs.size > 0 && b.eventRef && !eventRefs.has(b.eventRef)) {
      issues.push({
        id: `orphan-evt-${b.bookingRef}`,
        severity: 'warning',
        domain: 'Relationships',
        message: `Booking ${b.bookingRef} references missing event ${b.eventRef}.`,
      });
    }

    if (!isValidIsoLikeDate(b.bookingDate)) {
      issues.push({
        id: `invalid-dt-${b.bookingRef}`,
        severity: 'warning',
        domain: 'Bookings',
        message: `Booking ${b.bookingRef} has unparseable date "${b.bookingDate}".`,
      });
    }
  }

  for (const ev of input.events ?? []) {
    if (ev.available < 0) {
      issues.push({
        id: `neg-inv-${ev.eventRef}`,
        severity: 'critical',
        domain: 'Inventory',
        message: `Event ${ev.title} (${ev.eventRef}) shows negative available inventory (${ev.available}).`,
      });
    }
    if (orgRefs.size > 0 && ev.organizerRef && !orgRefs.has(ev.organizerRef)) {
      issues.push({
        id: `orphan-org-${ev.eventRef}`,
        severity: 'warning',
        domain: 'Relationships',
        message: `Event ${ev.eventRef} references unknown organizer ${ev.organizerRef}.`,
      });
    }
  }

  for (const r of input.refunds ?? []) {
    if (bookingRefs.size > 0 && r.bookingRef && !bookingRefs.has(r.bookingRef)) {
      issues.push({
        id: `orphan-ref-${r.refundRef}`,
        severity: 'warning',
        domain: 'Refunds',
        message: `Refund ${r.refundRef} references missing booking ${r.bookingRef}.`,
      });
    }
  }

  const seenTxns = new Set<string>();
  for (const t of input.transactions ?? []) {
    if (seenTxns.has(t.txnRef)) {
      issues.push({
        id: `dup-txn-${t.txnRef}`,
        severity: 'critical',
        domain: 'Finance',
        message: `Duplicate transaction reference ${t.txnRef} detected.`,
      });
    }
    seenTxns.add(t.txnRef);
  }

  return issues;
}
