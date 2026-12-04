import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTERS } from '../components/ui/FilterBar';
import {
  buildUnconfiguredSnapshot,
  fetchDashboardSnapshot,
} from '../data/dashboardAdapter';
import { computePercentDelta, formatCurrency } from '../utils/formatters';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Dashboard data truthfulness, verified zeros, empty/error states, and hybrid rules', () => {
  it('displays null/unavailable when backend API base URL is unconfigured (never fake zeros)', async () => {
    const snap = buildUnconfiguredSnapshot(DEFAULT_FILTERS, 'super_admin');
    const gmv = snap.executiveKpis.find((k) => k.id === 'gmv');
    const bookings = snap.executiveKpis.find((k) => k.id === 'total_bookings');
    const rev = snap.executiveKpis.find((k) => k.id === 'platform_revenue');

    expect(snap.backendConnected).toBe(false);
    expect(gmv?.status).toBe('unavailable');
    expect(gmv?.valueDisplay).toBeNull();
    expect(bookings?.status).toBe('unavailable');
    expect(bookings?.valueDisplay).toBeNull();
    expect(rev?.status).toBe('pending_rules');
    expect(snap.systemHealth.monitored).toBe(false);
  });

  it('displays verified 0 and ₹0 when API succeeds and confirms zero, while distinguishing empty tables and empty charts', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/financials')) {
        return jsonResponse({
          gmv: 0,
          platformCollectedCash: 0,
          platformCollectionCount: 0,
          organizerCollectedValue: 0,
          organizerCollectionCount: 0,
          eventOverrideCount: 0,
          rulesConfirmed: false,
          series: [],
        });
      }
      if (url.includes('/orders')) {
        return jsonResponse({
          totalBookings: 0,
          attempts: 0,
          confirmed: 0,
          distribution: [],
          recentBookings: [],
          recentTransactions: [],
        });
      }
      if (url.includes('/inventory')) {
        return jsonResponse({
          ticketsSold: 0,
          activeEventsCount: 0,
          events: [],
        });
      }
      if (url.includes('/organizations')) {
        return jsonResponse({ totalOrganizations: 0, items: [] });
      }
      if (url.includes('/customers')) {
        return jsonResponse({ totalCustomers: 0, topCities: [] });
      }
      if (url.includes('/gates')) {
        return jsonResponse({ todayCheckIns: 0 });
      }
      return jsonResponse({}, 501);
    };

    const snap = await fetchDashboardSnapshot(DEFAULT_FILTERS, 'super_admin', {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: mockFetch,
    });

    const gmv = snap.executiveKpis.find((k) => k.id === 'gmv');
    const bookings = snap.executiveKpis.find((k) => k.id === 'total_bookings');
    const rev = snap.executiveKpis.find((k) => k.id === 'platform_revenue');

    expect(gmv?.status).toBe('ready');
    expect(gmv?.valueDisplay).toBe('₹0');
    expect(bookings?.status).toBe('ready');
    expect(bookings?.valueDisplay).toBe('0');
    expect(rev?.status).toBe('pending_rules');
    expect(snap.financialSeriesState.status).toBe('empty');
    expect(snap.tables.recentBookings.status).toBe('empty');
    expect(snap.tables.recentTransactions.status).toBe('empty');
    expect(snap.topOrganizations.status).toBe('empty');
  });

  it('isolates failing endpoints into error state while healthy metrics load and keeps negative inventory verbatim', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/orders')) {
        return jsonResponse({ error: 'Upstream failure' }, 500);
      }
      if (url.includes('/financials')) {
        return jsonResponse({
          gmv: 5327000,
          platformCollectedCash: 3842000,
          platformCollectionCount: 4,
          organizerCollectedValue: 1485000,
          organizerCollectionCount: 1,
          eventOverrideCount: 1,
          rulesConfirmed: false,
          series: [{ label: 'Mon', gmv: 700000, platformCollectedCash: 500000, organizerCollectedValue: 200000, platformRevenue: null }],
        });
      }
      if (url.includes('/inventory')) {
        return jsonResponse({
          ticketsSold: 1390,
          activeEventsCount: 1,
          totalCapacity: 1400,
          sold: 1390,
          available: -4,
          reserved: 14,
          free: 0,
          events: [
            {
              eventRef: 'EVT-TEST-01',
              eventTitle: 'DreamHack India Finals',
              organizerName: 'Nodwin',
              collectionModel: 'platform',
              configSource: 'inherited',
              capacity: 1400,
              sold: 1390,
              reserved: 14,
              available: -4,
              free: 0,
              category: 'Gaming',
              status: 'Ongoing',
              gmv: 2085000,
              eventDate: '2026-12-04',
              city: 'New Delhi',
              state: 'Delhi',
              country: 'India',
            },
          ],
        });
      }
      return jsonResponse({}, 501);
    };

    const snap = await fetchDashboardSnapshot(DEFAULT_FILTERS, 'super_admin', {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: mockFetch,
    });

    const bookings = snap.executiveKpis.find((k) => k.id === 'total_bookings');
    const gmv = snap.executiveKpis.find((k) => k.id === 'gmv');
    expect(bookings?.status).toBe('error');
    expect(snap.bookingStats.status).toBe('error');
    expect(gmv?.status).toBe('ready');
    expect(snap.hybridComparison.platformCollectedCash).toBe(3842000);
    expect(snap.hybridComparison.organizerCollectedValue).toBe(1485000);
    expect(snap.financialPosition.recognizedPlatformRevenue).toBeNull();
    expect(snap.inventorySummary.negativeInventoryCount).toBe(1);
    expect(snap.inventorySummary.events[0].available).toBe(-4);
  });

  it('masks financial amounts for Support Executive', async () => {
    const snap = buildUnconfiguredSnapshot(DEFAULT_FILTERS, 'support_executive');
    const gmv = snap.executiveKpis.find((k) => k.id === 'gmv');
    expect(gmv?.status).toBe('masked');
  });

  it('suppresses percent delta on zero/null baseline and formats multiple currencies', () => {
    expect(computePercentDelta(100, 0)).toBeNull();
    expect(computePercentDelta(100, null)).toBeNull();
    expect(computePercentDelta(110, 100)).toBe(10);
    expect(formatCurrency(0, 'INR')).toBe('₹0');
    expect(formatCurrency(1000, 'USD')).toContain('$');
  });
});
