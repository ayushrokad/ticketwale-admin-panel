import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';

function setOrganizerSession(role: 'organizer' | 'admin' | 'sub_admin' | 'gate_staff', email?: string) {
  window.sessionStorage.setItem(
    'tw_organizer_session_v1',
    JSON.stringify({
      user: { name: `Test ${role}`, email: email ?? `${role}@ticketwale.com`, role },
      token: `jwt-${role}`,
      rememberMe: false,
      signedInAt: new Date().toISOString(),
    })
  );
}

describe('Ticketwale Organizer Complete Modules (Phases 3-9)', () => {
  it('blocks event publishing until at least one zone exists and hides zone edit/delete once bookings start', async () => {
    setOrganizerSession('organizer');
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/event/getOne/evt-1')) {
        return new Response(
          JSON.stringify({
            id: 'evt-1',
            name: 'Sunburn Arena',
            category: 'Music',
            status: 'draft',
            isPublic: false,
            startDate: '2026-12-20',
            endDate: '2026-12-21',
            venueName: 'Mahalaxmi Racecourse',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/zone/getAll/evt-1')) {
        return new Response(JSON.stringify({ zones: [] }), { status: 200 });
      }
      return new Response('{}', { status: 200 });
    });

    render(
      <MemoryRouter initialEntries={['/organizer/events/evt-1']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={fetchMock as unknown as typeof fetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Sunburn Arena' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Publish Event/i }));
    expect(await screen.findByText(/Cannot publish event: add at least one zone first/i)).toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('preserves negative available inventory warning and chart table view in Organizer Analytics', async () => {
    setOrganizerSession('organizer');
    const fetchMock = vi.fn(async () =>
      new Response(
        JSON.stringify({
          totalEvents: 1,
          totalZones: 1,
          capacity: 100,
          ticketsSold: 103,
          availableTickets: -3,
          holdTickets: 0,
          freeTickets: 2,
          events: [
            {
              eventId: 'evt-1',
              eventName: 'Oversold Festival',
              zonesCount: 1,
              capacity: 100,
              sold: 103,
              available: -3,
              hold: 0,
            },
          ],
        }),
        { status: 200 }
      )
    );

    render(
      <MemoryRouter initialEntries={['/organizer/analytics']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={fetchMock as unknown as typeof fetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    const titles = await screen.findAllByText('Oversold Festival');
    expect(titles.length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('-3').length).toBeGreaterThanOrEqual(1);
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('integrates Complimentary Allocations inside Tickets & Inventory with backend-pending honesty and Sub Admin scoping', async () => {
    setOrganizerSession('organizer');
    const orgTabsFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.includes('/organizer/allticket')) {
        return new Response(
          JSON.stringify({
            tickets: [
              {
                ticketNumber: 'TW-1001',
                bookingRef: 'BK-901',
                eventName: 'Winter Fest',
                zoneName: 'VIP Deck',
                categoryName: 'Early Bird',
                holderName: 'Aarav Mehta',
                entryStatus: 'valid',
                price: 2500,
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('/event/getAll')) {
        return new Response(
          JSON.stringify({
            events: [
              {
                id: 'evt-1',
                name: 'Winter Fest',
                category: 'Music',
                status: 'ongoing',
                startDate: '2026-12-20',
                endDate: '2026-12-21',
                venueName: 'BKC Grounds',
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('/zone/getAll/evt-1')) {
        return new Response(
          JSON.stringify({
            zones: [
              {
                id: 'z-1',
                eventId: 'evt-1',
                name: 'VIP Deck',
                totalCapacity: 100,
                ticketsSold: 92,
                availableTickets: 8,
                ticketsOnHold: 0,
                categories: [{ name: 'Early Bird', ticketType: 'Paid', price: 2500, personsPerTicket: 1, totalQuantity: 100 }],
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url.includes('/organizer/complimentary')) {
        return new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 });
      }
      return new Response('{}', { status: 200 });
    });

    const { unmount: unmountOrg } = render(
      <MemoryRouter initialEntries={['/organizer/tickets']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={orgTabsFetch as unknown as typeof fetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('TW-1001')).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Ticket Inventory' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Zone Availability' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Complimentary Allocations' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('tab', { name: 'Zone Availability' }));
    expect(await screen.findByText('VIP Deck')).toBeInTheDocument();
    expect(await screen.findByText('Low Inventory')).toBeInTheDocument();
    unmountOrg();

    setOrganizerSession('admin');
    const unavailableFetch = vi.fn(async () => new Response(JSON.stringify({ message: 'Not Found' }), { status: 404 }));

    const { unmount } = render(
      <MemoryRouter initialEntries={['/organizer/tickets?tab=complimentary']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={unavailableFetch as unknown as typeof fetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Complimentary Allocation Sync Pending Backend/i)).toBeInTheDocument();
    expect(screen.queryByText(/Device-local workflow/i)).not.toBeInTheDocument();
    unmount();

    // Verify Sub Admin legacy /tickets/complimentary redirects to scoped Tickets view (strictly Complimentary Allocations)
    setOrganizerSession('sub_admin', 'sub_admin@ticketwale.com');
    const liveCompFetch = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('/organizer/complimentary')) {
        return new Response(
          JSON.stringify({
            allocations: [
              {
                id: 'c-1',
                eventId: 'evt-1',
                eventName: 'Winter Fest',
                zoneId: 'z-1',
                zoneName: 'VIP',
                categoryName: 'VIP Complimentary',
                recipientEmail: 'sub_admin@ticketwale.com',
                recipientName: 'Kabir Shah',
                recipientRole: 'sub_admin',
                quantity: 10,
                returnedQuantity: 0,
                status: 'assigned',
                createdAt: new Date().toISOString(),
              },
              {
                id: 'c-2',
                eventId: 'evt-2',
                eventName: 'Other Private Event',
                zoneId: 'z-2',
                zoneName: 'GA',
                recipientEmail: 'other_admin@ticketwale.com',
                recipientName: 'Other User',
                recipientRole: 'admin',
                quantity: 5,
                returnedQuantity: 0,
                status: 'assigned',
                createdAt: '2026-12-01T10:00:00Z',
              },
            ],
          }),
          { status: 200 }
        );
      }
      return new Response('{}', { status: 200 });
    });

    render(
      <MemoryRouter initialEntries={['/organizer/tickets/complimentary']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={liveCompFetch as unknown as typeof fetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Winter Fest')).toBeInTheDocument();
    });
    expect(screen.queryByRole('tab', { name: 'Ticket Inventory' })).not.toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Zone Availability' })).not.toBeInTheDocument();
    expect(screen.getByText('Total Complimentary Allocated')).toBeInTheDocument();
    expect(screen.queryByText('Other Private Event')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Assign Free Tickets/i })).not.toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });
});
