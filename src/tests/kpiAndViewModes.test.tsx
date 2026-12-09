import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import {
  deriveCustomerSummary,
  deriveOrganizationSummary,
  isWithinLastCalendarDays,
} from '../data/dataDerivation';
import { getLocalPreviewResource } from '../data/localPreviewDataset';
import * as apiClient from '../services/apiClient';
import type { CustomerRecord, OrganizationRecord } from '../types/entities';

function makeOrg(overrides: Partial<OrganizationRecord>): OrganizationRecord {
  return {
    orgRef: 'ORG-1',
    name: 'Test Org',
    contactPerson: 'Owner',
    email: 'org@example.com',
    phoneMasked: '+91 98***001',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    registrationDate: '2026-01-01',
    collectionModel: 'platform',
    financialConfigStatus: 'Configured',
    totalEvents: 1,
    activeEvents: 1,
    totalBookings: 10,
    ticketsSold: 25,
    gmv: 50000,
    currency: 'INR',
    accountStatus: 'Active',
    ...overrides,
  };
}

function makeCustomer(overrides: Partial<CustomerRecord>): CustomerRecord {
  return {
    customerRef: 'CUS-1',
    name: 'Test Customer',
    email: 'customer@example.com',
    phoneMasked: '+91 98***001',
    registrationDate: '2026-12-05',
    country: 'India',
    state: 'Maharashtra',
    city: 'Mumbai',
    totalBookings: 1,
    ticketsPurchased: 2,
    qualifyingSpend: 3000,
    refundTotal: 0,
    currency: 'INR',
    lastBookingDate: '2026-12-05',
    accountStatus: 'Active',
    buyerSegment: 'First-Time',
    ...overrides,
  };
}

describe('KPI Definitions & Reusable Table/Card View Mode', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
        removeItem: (k: string) => {
          store.delete(k);
        },
        clear: () => store.clear(),
      },
    });

    vi.spyOn(apiClient, 'fetchApiResource').mockImplementation(
      async (path, params = {}, unavailableMessage) => {
        const preview = getLocalPreviewResource(path, params);
        if (preview !== null) {
          return {
            status: 'ready',
            data: preview as never,
            lastUpdated: apiClient.stampNow(),
          };
        }
        return {
          status: 'unavailable',
          reason: unavailableMessage ?? 'No live source is currently connected for this module.',
          lastUpdated: apiClient.stampNow(),
        };
      }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('derives mutually exclusive Organization KPIs without double-counting', () => {
    const sample: OrganizationRecord[] = [
      makeOrg({ orgRef: 'ORG-1', accountStatus: 'Active', totalEvents: 3 }),
      // Duplicate ref must be deduplicated
      makeOrg({ orgRef: 'ORG-1', accountStatus: 'Active', totalEvents: 3 }),
      // Suspended with 0 events counts ONLY as suspended, never withoutEvents
      makeOrg({ orgRef: 'ORG-2', accountStatus: 'Suspended', totalEvents: 0 }),
      // Active with 0 events counts ONLY in withoutEvents, never in active
      makeOrg({ orgRef: 'ORG-3', accountStatus: 'Active', totalEvents: 0 }),
      // Inactive with 0 events counts in withoutEvents, not suspended/active
      makeOrg({ orgRef: 'ORG-4', accountStatus: 'Inactive', totalEvents: 0 }),
    ];

    const summary = deriveOrganizationSummary(sample);
    expect(summary.total).toBe(4);
    expect(summary.active).toBe(1);
    expect(summary.withoutEvents).toBe(2);
    expect(summary.suspended).toBe(1);
    expect(summary.active + summary.withoutEvents + summary.suspended).toBe(summary.total);
  });

  it('calculates 7-day calendar window (IST) and mutually exclusive Repeat Customer Rate', () => {
    const refDate = new Date('2026-12-07T06:00:00Z'); // 2026-12-07 11:30 IST
    expect(isWithinLastCalendarDays('2026-12-07', 7, 'Asia/Kolkata', refDate)).toBe(true);
    expect(isWithinLastCalendarDays('2026-12-01', 7, 'Asia/Kolkata', refDate)).toBe(true);
    expect(isWithinLastCalendarDays('2026-11-30', 7, 'Asia/Kolkata', refDate)).toBe(false);
    expect(isWithinLastCalendarDays('2026-12-08', 7, 'Asia/Kolkata', refDate)).toBe(false);

    const customers: CustomerRecord[] = [
      makeCustomer({ customerRef: 'CUS-1', registrationDate: '2026-12-06', totalBookings: 3, accountStatus: 'Active' }),
      // Duplicate ref should not inflate counts
      makeCustomer({ customerRef: 'CUS-1', registrationDate: '2026-12-06', totalBookings: 3, accountStatus: 'Active' }),
      makeCustomer({ customerRef: 'CUS-2', registrationDate: '2026-12-01', totalBookings: 1, accountStatus: 'Active' }),
      makeCustomer({ customerRef: 'CUS-3', registrationDate: '2026-11-20', totalBookings: 1, accountStatus: 'Suspended' }),
      // Zero bookings should not enter buyer denominator
      makeCustomer({ customerRef: 'CUS-4', registrationDate: '2026-11-15', totalBookings: 0, accountStatus: 'Active' }),
    ];

    const summary = deriveCustomerSummary(customers, refDate);
    expect(summary.total).toBe(4);
    expect(summary.newCustomersLast7d).toBe(2);
    expect(summary.activeCustomers).toBe(3);
    expect(summary.repeatBuyers).toBe(1);
    expect(summary.oneTimeBuyers).toBe(2);
    expect(summary.buyersWithQualifyingBookings).toBe(3);
    expect(summary.repeatRatePct).toBe(33.3);

    const zeroBuyersSummary = deriveCustomerSummary(
      [makeCustomer({ customerRef: 'CUS-9', totalBookings: 0 })],
      refDate
    );
    expect(zeroBuyersSummary.repeatRatePct).toBeNull();
  });

  it('renders Organizations 4-KPI layout, Card View parity, and Org Detail Member Roles distinction', async () => {
    window.history.pushState({}, '', '/organizations');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Organizations' })).toBeInTheDocument();
    expect(await screen.findByText('Spacebound Live')).toBeInTheDocument();

    // Required 4 KPIs present; removed KPIs absent
    expect(screen.getByText('Total Organizers')).toBeInTheDocument();
    expect(screen.getByText('Active Organizers')).toBeInTheDocument();
    expect(screen.getByText('Organizers Without Events')).toBeInTheDocument();
    expect(screen.getByText('Suspended Organizers')).toBeInTheDocument();
    expect(screen.queryByText('New Organizers')).not.toBeInTheDocument();
    expect(screen.queryByText('Newly Registered')).not.toBeInTheDocument();
    expect(screen.queryByText('With Active Events')).not.toBeInTheDocument();
    expect(screen.queryByText('Organizers With Active Events')).not.toBeInTheDocument();

    // Switch to Card View and confirm search filter & card action parity
    const cardsTab = screen.getByRole('tab', { name: 'Cards' });
    fireEvent.click(cardsTab);
    expect(cardsTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    const cardsBeforeFilter = document.querySelectorAll('.tw-record-card').length;
    expect(cardsBeforeFilter).toBeGreaterThan(0);

    const searchInput = screen.getByPlaceholderText(/Search organization name/i);
    fireEvent.change(searchInput, { target: { value: 'Spacebound' } });
    expect(document.querySelectorAll('.tw-record-card').length).toBe(1);

    // Switch back to Table View keeping search filter intact
    fireEvent.click(screen.getByRole('tab', { name: 'Table' }));
    expect(screen.getByRole('table')).toBeInTheDocument();
    expect((screen.getByPlaceholderText(/Search organization name/i) as HTMLInputElement).value).toBe('Spacebound');

    // Open Spacebound detail and inspect Team -> Member Roles
    fireEvent.click(screen.getAllByRole('button', { name: /^View$/i })[0]);
    expect(await screen.findByRole('tab', { name: 'Team' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Team' }));

    expect(await screen.findByRole('heading', { name: 'Member Roles' })).toBeInTheDocument();
    expect(screen.getByText(/Strictly separate from internal Ticketwale platform Super Admin permissions/i)).toBeInTheDocument();
    expect(screen.getAllByText('Admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Sub Admin').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Gate Staff').length).toBeGreaterThan(0);
  });

  it('renders Customers 4-KPI layout and keeps Table/Card preference isolated per tab', async () => {
    window.history.pushState({}, '', '/organizations');
    const { unmount } = render(<App />);
    await screen.findByRole('heading', { name: 'Organizations' });

    // Wait for organization rows to finish loading, then switch to Cards
    expect(await screen.findByText('Spacebound Live')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Cards' }));
    expect(window.localStorage.getItem('tw_view_mode:organizations.list')).toBe('card');
    unmount();

    // Navigate to Customers: should remain in Table mode independently
    window.history.pushState({}, '', '/customers');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Customers' })).toBeInTheDocument();
    expect(await screen.findByText('Ananya Deshmukh')).toBeInTheDocument();

    expect(screen.getByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Cards' })).toHaveAttribute('aria-selected', 'false');

    // Verify Customers 4-KPI layout & removed cards
    expect(screen.getByText('Total Customers')).toBeInTheDocument();
    expect(screen.getByText('New Customers — Last 7 Days')).toBeInTheDocument();
    expect(screen.getByText('Active Customers')).toBeInTheDocument();
    expect(screen.getByText('Repeat Customer Rate')).toBeInTheDocument();
    expect(screen.queryByText('First-Time Buyers')).not.toBeInTheDocument();
    expect(screen.queryByText('Returning Buyers')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Metric definition for Repeat Customer Rate' })).toBeInTheDocument();

    // Switch Customers to Cards and verify search filter persistence
    fireEvent.click(screen.getByRole('tab', { name: 'Cards' }));
    expect(window.localStorage.getItem('tw_view_mode:customers.list')).toBe('card');
    expect(document.querySelectorAll('.tw-record-card').length).toBeGreaterThan(0);
    const custSearch = screen.getByPlaceholderText(/Search name, customer ref/i);
    fireEvent.change(custSearch, { target: { value: 'Ananya' } });
    await waitFor(() => {
      expect(document.querySelectorAll('.tw-record-card').length).toBe(1);
    });
  });

  it('supports Table/Card switching on Finance Transactions and Support Conversations with <= 1 primary CTA', async () => {
    window.history.pushState({}, '', '/financial-management/transactions');
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { name: 'Financial Management' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Cards' }));
    await waitFor(() => {
      expect(document.querySelectorAll('.tw-record-card').length).toBeGreaterThan(0);
    });
    unmount();

    window.history.pushState({}, '', '/support');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Support & Chats' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: 'Cards' }));
    await waitFor(() => {
      expect(document.querySelectorAll('.tw-record-card').length).toBeGreaterThan(0);
    });
    expect(document.querySelectorAll('.tw-btn-primary').length).toBeLessThanOrEqual(1);
  });
});
