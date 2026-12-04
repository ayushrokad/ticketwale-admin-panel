import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from '../App';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Single production Super Admin Dashboard (Page 01)', () => {
  it('renders clean unavailable states without developer banners, demo/dummy labels, or Soon badges', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();

    const fullText = document.body.textContent ?? '';
    expect(fullText).not.toMatch(/\bdemo\b/i);
    expect(fullText).not.toMatch(/\bdummy\b/i);
    expect(fullText).not.toMatch(/\bSoon\b/);
    expect(fullText).not.toMatch(/Backend Endpoints Unconfigured/i);

    fireEvent.click(screen.getByRole('button', { name: /Inspect definition for Gross Merchandise Value/i }));
    expect(screen.getByRole('dialog', { name: /Gross Merchandise Value/i })).toBeInTheDocument();
    expect(screen.getByText(/booking_confirmed_at/i)).toBeInTheDocument();

    const primaryBtns = document.querySelectorAll('.tw-btn-primary');
    expect(primaryBtns.length).toBeLessThanOrEqual(1);
  });

  it('renders verified zeros, empty states, and isolated error recovery when API returns mixed states', async () => {
    let ordersShouldFail = true;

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
        if (ordersShouldFail) {
          return jsonRes({ message: 'Orders service timeout' }, 503);
        }
        return jsonRes({
          totalBookings: 0,
          attempts: 0,
          confirmed: 0,
          distribution: [],
          recentBookings: [],
          recentTransactions: [],
        });
      }
      return jsonRes({}, 501);
    };

    render(<App apiBaseUrlOverride="https://api.ticketwale.test" fetchImpl={mockFetch} />);

    await waitFor(() => {
      expect(screen.getAllByText('₹0').length).toBeGreaterThanOrEqual(3);
    });

    expect(screen.getByText('No chart data available')).toBeInTheDocument();
    expect(screen.getByText('Booking Performance & Status Distribution failed to load')).toBeInTheDocument();

    ordersShouldFail = false;
    fireEvent.click(screen.getAllByRole('button', { name: /Retry/i })[0]);
    await waitFor(() => {
      expect(screen.getByText('No bookings found')).toBeInTheDocument();
    });
  });

  it('restricts financial export CTA when role is Support Executive', async () => {
    render(<App initialRole="support_executive" />);
    await screen.findByRole('heading', { name: 'Main Dashboard' });
    expect(screen.queryByRole('button', { name: /Export Snapshot/i })).not.toBeInTheDocument();
    expect(screen.getAllByText('Restricted').length).toBeGreaterThan(0);
  });
});
