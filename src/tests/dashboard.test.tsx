import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Single production Super Admin Dashboard (Page 01)', () => {
  it('renders the 6-section executive overview with clean unavailable states and max 1 primary button', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();

    const fullText = document.body.textContent ?? '';
    expect(fullText).not.toMatch(/\bdemo\b/i);
    expect(fullText).not.toMatch(/\bdummy\b/i);
    expect(fullText).not.toMatch(/\bSoon\b/);
    expect(fullText).not.toMatch(/Backend Endpoints Unconfigured/i);

    // Strictly 4 primary KPIs on the executive overview
    const kpiSection = screen.getByRole('region', { name: 'Primary Executive KPIs' });
    expect(kpiSection.querySelectorAll('.tw-card')).toHaveLength(4);
    expect(within(kpiSection).getByText('Total Bookings')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Tickets Sold')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Active Events')).toBeInTheDocument();
    expect(within(kpiSection).getByText('Gross Merchandise Value')).toBeInTheDocument();

    // Balanced secondary Platform Ecosystem KPI grouping (organizers & customers)
    const ecoSection = screen.getByRole('region', { name: 'Platform Ecosystem KPIs' });
    expect(within(ecoSection).getByRole('heading', { name: 'Platform Ecosystem' })).toBeInTheDocument();
    expect(ecoSection.querySelectorAll('.tw-card.tw-card-compact')).toHaveLength(4);
    expect(within(ecoSection).getByText('Total Organizers')).toBeInTheDocument();
    expect(within(ecoSection).getByText('Active Organizers')).toBeInTheDocument();
    expect(within(ecoSection).getByText('Total Customers')).toBeInTheDocument();
    expect(within(ecoSection).getByText('Active Customers')).toBeInTheDocument();

    // All remaining 5 overview cards are present
    expect(screen.getByRole('heading', { name: 'Performance Over Time' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Needs Attention' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: "Today's Check-ins" })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top Performing Events' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Recent Activity' })).toBeInTheDocument();

    // Detailed widgets were relocated off the main dashboard
    expect(screen.queryByRole('heading', { name: 'Collection Model Comparison' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Platform Financial Position' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Booking Performance & Status Distribution' })).not.toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'System Health' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Inspect definition for Gross Merchandise Value/i }));
    expect(screen.getByRole('dialog', { name: /Gross Merchandise Value/i })).toBeInTheDocument();
    expect(screen.getByText(/booking_confirmed_at/i)).toBeInTheDocument();

    const primaryBtns = document.querySelectorAll('.tw-btn-primary');
    expect(primaryBtns.length).toBeLessThanOrEqual(1);
  });

  it('renders verified zeros, empty states, and isolated error recovery when API returns mixed states', async () => {
    window.history.pushState({}, '', '/dashboard');
    let activityShouldFail = true;

    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/financials')) {
        return jsonRes({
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
        return jsonRes({
          totalBookings: 0,
          attempts: 0,
          confirmed: 0,
          distribution: [],
          recentBookings: [],
          recentTransactions: [],
        });
      }
      if (url.includes('/inventory')) {
        return jsonRes({
          ticketsSold: 0,
          activeEventsCount: 0,
          events: [],
        });
      }
      if (url.includes('/activity')) {
        if (activityShouldFail) {
          return jsonRes({ message: 'Activity service timeout' }, 503);
        }
        return jsonRes({
          recentActivity: [],
          alerts: [],
        });
      }
      return jsonRes({}, 501);
    };

    render(<App apiBaseUrlOverride="https://api.ticketwale.test" fetchImpl={mockFetch} />);

    await waitFor(() => {
      expect(screen.getByText('₹0')).toBeInTheDocument();
    });

    expect(screen.getByText('No chart data available')).toBeInTheDocument();
    expect(screen.getByText('Alerts stream failed')).toBeInTheDocument();
    expect(screen.getByText('Activity feed failed')).toBeInTheDocument();
    expect(screen.getByText('No active events found')).toBeInTheDocument();

    activityShouldFail = false;
    fireEvent.click(screen.getAllByRole('button', { name: /Retry/i })[0]);
    await waitFor(() => {
      expect(screen.getByText('All clear')).toBeInTheDocument();
      expect(screen.getByText('No activity recorded')).toBeInTheDocument();
    });
  });

  it('switches trend metrics between GMV, Bookings, and Tickets Sold with Chart and Data table views', async () => {
    window.history.pushState({}, '', '/dashboard');
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/financials')) {
        return jsonRes({
          gmv: 500000,
          rulesConfirmed: true,
          series: [
            {
              label: 'Mon',
              gmv: 200000,
              platformCollectedCash: 120000,
              organizerCollectedValue: 80000,
              platformRevenue: 16000,
              bookings: 110,
              ticketsSold: 240,
            },
            {
              label: 'Tue',
              gmv: 300000,
              platformCollectedCash: 200000,
              organizerCollectedValue: 100000,
              platformRevenue: 24000,
              bookings: 165,
              ticketsSold: 360,
            },
          ],
        });
      }
      if (url.includes('/orders')) {
        return jsonRes({ totalBookings: 275, confirmed: 275 });
      }
      if (url.includes('/inventory')) {
        return jsonRes({
          ticketsSold: 600,
          activeEventsCount: 1,
          events: [
            {
              eventRef: 'EVT-1',
              eventTitle: 'Sunburn Arena',
              organizerName: 'Spacebound Live',
              collectionModel: 'platform',
              configSource: 'inherited',
              capacity: 1000,
              sold: 600,
              reserved: 20,
              available: 380,
              free: 0,
              category: 'Music',
              status: 'Ongoing',
              gmv: 500000,
              eventDate: '2026-12-18',
              city: 'Mumbai',
              state: 'Maharashtra',
              country: 'India',
            },
          ],
        });
      }
      if (url.includes('/gates')) {
        return jsonRes({ todayCheckIns: 410, checkInRatePct: 68.3, remainingEligible: 190 });
      }
      if (url.includes('/activity')) {
        return jsonRes({
          alerts: [
            {
              id: 'ALT-1',
              severity: 'warning',
              title: 'Payment gateway latency alert',
              description: 'Elevated retry rate.',
              detectedAt: '2026-12-11T10:00:00Z',
              relatedEntity: 'Razorpay Route',
              destinationPath: '/alerts',
              status: 'Open',
            },
          ],
          recentActivity: [
            {
              id: 'ACT-1',
              type: 'booking_confirmed',
              summary: 'Confirmed 4 passes for Sunburn Arena',
              entityRef: 'TW-100',
              actor: 'Aarav',
              timestamp: '2026-12-11T10:05:00Z',
            },
          ],
        });
      }
      return jsonRes({}, 501);
    };

    render(<App apiBaseUrlOverride="https://api.ticketwale.test" fetchImpl={mockFetch} />);

    expect(await screen.findByText('Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText('Payment gateway latency alert')).toBeInTheDocument();
    expect(screen.getByText('Confirmed 4 passes for Sunburn Arena')).toBeInTheDocument();
    expect(screen.getByText('410')).toBeInTheDocument();
    expect(screen.getByText('68.3%')).toBeInTheDocument();

    // Switch metric tabs cleanly
    fireEvent.click(screen.getByRole('tab', { name: 'Bookings' }));
    expect(screen.getByRole('img', { name: /Confirmed bookings volume trend over time/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Tickets Sold' }));
    expect(screen.getByRole('img', { name: /Tickets sold volume trend over time/i })).toBeInTheDocument();

    // Switch to accessible Data table view
    fireEvent.click(screen.getByRole('tab', { name: 'Data table' }));
    expect(screen.getByRole('cell', { name: 'Mon' })).toBeInTheDocument();
    expect(screen.getByRole('cell', { name: '360' })).toBeInTheDocument();
  });

  it('restricts financial export CTA and GMV chart when role is Support Executive', async () => {
    window.history.pushState({}, '', '/dashboard');
    render(<App initialRole="support_executive" />);
    await screen.findByRole('heading', { name: 'Main Dashboard' });
    expect(screen.queryByRole('button', { name: /Export Snapshot/i })).not.toBeInTheDocument();
    expect(screen.getAllByText('Restricted').length).toBeGreaterThan(0);

    // Selecting GMV tab keeps financial trend restricted
    fireEvent.click(screen.getByRole('tab', { name: 'GMV' }));
    expect(screen.getByText(/Financial charts are restricted to Executive and Finance roles/i)).toBeInTheDocument();
  });

  it('renders relocated System Health in Alerts Center and Booking Status Distribution in Platform Analytics', async () => {
    window.history.pushState({}, '', '/alerts');
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { name: 'Alerts Center' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'System Health' })).toBeInTheDocument();
    unmount();

    window.history.pushState({}, '', '/platform-analytics/bookings');
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Platform Analytics' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Booking Performance & Status Distribution' })).toBeInTheDocument();
  });
});
