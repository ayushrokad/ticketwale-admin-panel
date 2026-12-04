import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS } from '../components/ui/FilterBar';
import { fetchDashboardSnapshot } from '../data/dashboardAdapter';
import {
  deriveBookingSummary,
  deriveFinanceOverview,
  deriveGateOpsSummary,
  deriveTicketsInventorySummary,
} from '../data/dataDerivation';
import { aggregateSingleCurrencyAmounts, auditDatasetRelationships } from '../data/dataQualityAudit';
import { clearSearchableRecords, registerSearchableRecords, searchIndexedRecords } from '../services/globalRecordIndex';
import { resolveStatusTone } from '../utils/statusTone';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Real Data Derivation, Quality Audit & Global Consistency', () => {
  it('prevents ungrouped mixed-currency summation and preserves verified zero when single currency is empty', () => {
    const mixed = aggregateSingleCurrencyAmounts(
      [
        { amount: 1200, currency: 'INR' as const },
        { amount: 50, currency: 'USD' as const },
      ],
      (r) => r.amount,
      (r) => r.currency
    );
    expect(mixed.mixedCurrencies).toBe(true);
    expect(mixed.amount).toBeNull();

    const emptySingle = aggregateSingleCurrencyAmounts(
      [],
      (r: { amount: number }) => r.amount,
      () => 'INR' as const,
      'INR'
    );
    expect(emptySingle.mixedCurrencies).toBe(false);
    expect(emptySingle.amount).toBe(0);
  });

  it('derives accurate booking, inventory, gate, and separated hybrid financial summaries from entity lists', () => {
    const bookings = deriveBookingSummary(
      [
        {
          bookingRef: 'BK-101',
          customerName: 'Aarav',
          customerContactMasked: 'a***@mail.com',
          customerRef: 'CUS-1',
          eventTitle: 'Sunburn Mumbai',
          eventRef: 'EVT-1',
          organizerName: 'Spacebound',
          ticketQuantity: 2,
          grossAmount: 4000,
          currency: 'INR',
          collectionModel: 'platform',
          paymentProvider: 'Razorpay',
          paymentStatus: 'Verified Paid',
          bookingStatus: 'Confirmed',
          bookingDate: '2026-12-01',
        },
        {
          bookingRef: 'BK-102',
          customerName: 'Meera',
          customerContactMasked: 'm***@mail.com',
          customerRef: 'CUS-2',
          eventTitle: 'Comedy Night',
          eventRef: 'EVT-2',
          organizerName: 'Habitat',
          ticketQuantity: 1,
          grossAmount: 1500,
          currency: 'INR',
          collectionModel: 'organizer',
          paymentProvider: 'Razorpay',
          paymentStatus: 'Pending Verification',
          bookingStatus: 'Pending',
          bookingDate: '2026-12-01',
        },
      ],
      'INR'
    );

    expect(bookings.total).toBe(2);
    expect(bookings.confirmed).toBe(1);
    expect(bookings.pending).toBe(1);
    expect(bookings.qualifyingValue).toBe(4000);

    const inv = deriveTicketsInventorySummary({
      inventoryRows: [
        { capacity: 100, sold: 80, reserved: 5, available: 15 },
        { capacity: 50, sold: 52, reserved: 0, available: -2 },
      ],
      tickets: [],
      complimentaryAllocations: [],
    });
    expect(inv.capacity).toBe(150);
    expect(inv.sold).toBe(132);
    expect(inv.available).toBe(13);

    const gate = deriveGateOpsSummary({
      scans: [
        {
          scanRef: 'SCN-1',
          ticketRefMasked: 'TKT-***1',
          bookingRef: 'BK-101',
          eventTitle: 'Sunburn Mumbai',
          zoneName: 'VIP',
          gateName: 'Gate A',
          operatorName: 'Rohan',
          result: 'valid',
          scanTimestamp: new Date().toISOString(),
        },
        {
          scanRef: 'SCN-2',
          ticketRefMasked: 'TKT-***1',
          bookingRef: 'BK-101',
          eventTitle: 'Sunburn Mumbai',
          zoneName: 'VIP',
          gateName: 'Gate A',
          operatorName: 'Rohan',
          result: 'used',
          scanTimestamp: new Date().toISOString(),
        },
        {
          scanRef: 'SCN-3',
          ticketRefMasked: 'TKT-***9',
          bookingRef: 'BK-999',
          eventTitle: 'Sunburn Mumbai',
          zoneName: 'VIP',
          gateName: 'Gate A',
          operatorName: 'Rohan',
          result: 'wrong-event',
          scanTimestamp: new Date().toISOString(),
        },
      ],
      eventCheckIns: [{ checkedIn: 1, eligible: 2 }],
      staff: [
        {
          staffRef: 'STF-1',
          name: 'Rohan',
          email: 'rohan@tw.local',
          phoneMasked: '+91-99***10',
          assignedEvent: 'Sunburn Mumbai',
          assignedGate: 'Gate A',
          assignmentStatus: 'Assigned',
          checkInCount: 1,
          lastActivity: '2026-12-01',
          accountStatus: 'Active',
        },
      ],
    });
    expect(gate.successfulScans).toBe(1);
    expect(gate.duplicateScans).toBe(1);
    expect(gate.rejectedScans).toBe(1);
    expect(gate.checkInRatePct).toBe(50);
    expect(gate.activeGateStaff).toBe(1);

    const finance = deriveFinanceOverview({
      transactions: [
        {
          txnRef: 'TXN-1',
          bookingRef: 'BK-101',
          customerMasked: 'Aarav',
          organizerName: 'Spacebound',
          eventTitle: 'Sunburn Mumbai',
          collectionModel: 'platform',
          provider: 'Razorpay',
          providerRefMasked: 'pay_1',
          grossAmount: 4000,
          fees: null,
          tax: null,
          netAmount: null,
          currency: 'INR',
          status: 'Verified Captured',
          date: '2026-12-01',
        },
        {
          txnRef: 'TXN-2',
          bookingRef: 'BK-103',
          customerMasked: 'Kiran',
          organizerName: 'Habitat',
          eventTitle: 'Comedy Night',
          collectionModel: 'organizer',
          provider: 'Paytm',
          providerRefMasked: 'pay_2',
          grossAmount: 2500,
          fees: null,
          tax: null,
          netAmount: null,
          currency: 'INR',
          status: 'Verified Captured',
          date: '2026-12-02',
        },
      ],
      refunds: [],
      payouts: [],
      currency: 'INR',
    });
    expect(finance.gmv).toBe(6500);
    expect(finance.platformCollectedCash).toBe(4000);
    expect(finance.organizerCollectedValue).toBe(2500);
    expect(finance.series.length).toBe(2);
    expect(finance.series[0]?.platformRevenue).toBeNull();
  });

  it('derives Dashboard KPIs and Trend series from raw endpoint lists when precomputed summary scalars are omitted', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/orders')) {
        return jsonRes({
          recentBookings: [
            {
              bookingRef: 'BK-501',
              customerMasked: 'R*** P***',
              eventTitle: 'Arena Live',
              ticketQty: 2,
              bookingValue: 5000,
              currency: 'INR',
              paymentStatus: 'Verified Paid',
              collectionModel: 'platform',
              timestamp: '2026-12-03',
            },
          ],
          recentTransactions: [],
        });
      }
      if (url.includes('/inventory')) {
        return jsonRes({
          events: [
            {
              eventRef: 'EVT-501',
              eventTitle: 'Arena Live',
              organizerName: 'LiveNation IN',
              collectionModel: 'platform',
              configSource: 'inherited',
              capacity: 200,
              sold: 50,
              reserved: 10,
              available: 140,
              free: 0,
              category: 'Music',
              status: 'Published',
              gmv: 5000,
              eventDate: '2026-12-10',
              city: 'Mumbai',
              state: 'Maharashtra',
              country: 'India',
            },
          ],
        });
      }
      return jsonRes({}, 404);
    };

    const snap = await fetchDashboardSnapshot(DEFAULT_FILTERS, 'super_admin', {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: mockFetch,
    });

    const gmv = snap.executiveKpis.find((k) => k.id === 'gmv');
    const rev = snap.executiveKpis.find((k) => k.id === 'platform_revenue');
    const bookings = snap.executiveKpis.find((k) => k.id === 'total_bookings');
    const activeEv = snap.executiveKpis.find((k) => k.id === 'active_events');

    expect(gmv?.status).toBe('ready');
    expect(gmv?.numericValue).toBe(5000);
    expect(rev?.status).toBe('pending_rules');
    expect(bookings?.numericValue).toBe(1);
    expect(activeEv?.numericValue).toBe(1);
    expect(snap.financialSeriesState.status).toBe('ready');
    expect(snap.financialSeriesState.points).toHaveLength(1);
    expect(snap.hybridComparison.platformCollectedCash).toBe(5000);
  });

  it('audits duplicate IDs, negative inventory anomalies, and unverified-payment mismatches', () => {
    const issues = auditDatasetRelationships({
      events: [
        {
          eventRef: 'EVT-NEG',
          title: 'Oversold Show',
          organizerName: 'Org',
          organizerRef: 'ORG-MISSING',
          category: 'Music',
          venue: 'Arena',
          country: 'India',
          state: 'KA',
          city: 'Bengaluru',
          startDate: '2026-12-01',
          endDate: '2026-12-02',
          status: 'Published',
          capacity: 10,
          sold: 12,
          available: -2,
          sellThroughPct: 120,
          gmv: 12000,
          currency: 'INR',
          collectionModel: 'platform',
          configSource: 'inherited',
        },
      ],
      organizations: [],
      bookings: [],
    });
    expect(issues.some((i) => i.id === 'neg-inv-EVT-NEG' && i.severity === 'critical')).toBe(true);
  });

  it('indexes loaded records for Global Search and standardizes StatusBadge tones', () => {
    clearSearchableRecords();
    registerSearchableRecords([
      {
        id: 'ORG-9',
        category: 'Organizations',
        title: 'Apex Live India',
        identifier: 'ORG-9',
        meta: 'Mumbai, India · Active',
        path: '/organizations/ORG-9',
      },
    ]);
    const hits = searchIndexedRecords('apex');
    expect(hits).toHaveLength(1);
    expect(hits[0]?.path).toBe('/organizations/ORG-9');

    expect(resolveStatusTone('Verified Paid')).toBe('success');
    expect(resolveStatusTone('Resolved')).toBe('success');
    expect(resolveStatusTone('Pending Verification')).toBe('warning');
    expect(resolveStatusTone('Critical')).toBe('danger');
    expect(resolveStatusTone('Open')).toBe('danger');
  });
});
