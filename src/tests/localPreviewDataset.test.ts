import { describe, expect, it } from 'vitest';
import {
  buildLocalPreviewDashboardSnapshot,
  getLocalPreviewResource,
} from '../data/localPreviewDataset';
import { fetchApiResource } from '../services/apiClient';
import type { DashboardFilterState } from '../types/dashboard';

const DEFAULT_FILTERS: DashboardFilterState = {
  datePreset: 'last_7d',
  customStart: '',
  customEnd: '',
  comparison: 'previous_period',
  collectionModel: 'all',
  organizationId: 'all',
  eventId: 'all',
  eventCategory: 'all',
  eventStatus: 'all',
  country: 'all',
  state: 'all',
  city: 'all',
  bookingStatus: 'all',
  paymentStatus: 'all',
  ticketCategory: 'all',
  paymentGateway: 'all',
  currency: 'INR',
};

describe('localPreviewDataset', () => {
  it('reconciles dashboard KPIs and financial totals', () => {
    const snap = buildLocalPreviewDashboardSnapshot(DEFAULT_FILTERS, 'super_admin');

    expect(snap.backendConnected).toBe(true);
    expect(snap.executiveKpis.length).toBeGreaterThanOrEqual(6);
    expect(snap.hybridComparison.platformCollectedCash + snap.hybridComparison.organizerCollectedValue).toBe(
      snap.executiveKpis[0].numericValue
    );
    expect(snap.financialSeriesState.points.length).toBeGreaterThan(0);
    expect(snap.bookingStats.distribution.length).toBeGreaterThan(0);
    expect(snap.topOrganizations.rows.length).toBeGreaterThan(0);
  });

  it('populates all 15 non-dashboard module endpoints', () => {
    const endpoints = [
      '/api/super-admin/activity',
      '/api/super-admin/alerts',
      '/api/super-admin/organizations',
      '/api/super-admin/events',
      '/api/super-admin/customers',
      '/api/super-admin/bookings',
      '/api/super-admin/tickets',
      '/api/super-admin/finance',
      '/api/super-admin/platform-team',
      '/api/super-admin/gates',
      '/api/super-admin/support/conversations',
      '/api/super-admin/notifications',
      '/api/super-admin/reports',
      '/api/super-admin/roles',
      '/api/super-admin/analytics/overview',
    ];

    for (const ep of endpoints) {
      const res = getLocalPreviewResource<Record<string, unknown>>(ep);
      expect(res, `Expected populated response for ${ep}`).not.toBeNull();
      const hasCollection =
        Array.isArray(res?.items) ||
        Array.isArray(res?.transactions) ||
        Array.isArray(res?.tickets) ||
        Array.isArray(res?.scans) ||
        Array.isArray(res?.financialSeries);
      expect(hasCollection, `Expected valid page response shape for ${ep}`).toBe(true);
    }
  });

  it('keeps fetchApiResource unavailable in Vitest/production when baseUrl is empty', async () => {
    const outcome = await fetchApiResource('/api/super-admin/organizations', {}, 'Unavailable', {
      baseUrl: '',
    });
    expect(outcome.status).toBe('unavailable');
  });
});
