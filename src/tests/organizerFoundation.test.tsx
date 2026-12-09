import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';
import { hasOrganizerPermission } from '../features/organizer/auth/organizerPermissions';

describe('Ticketwale Organizer Panel — Foundation & Dashboard', () => {
  it('enforces strict role-based permissions across Organizer, Admin, Sub Admin, and Gate Staff', () => {
    expect(hasOrganizerPermission('organizer', 'analytics')).toBe(true);
    expect(hasOrganizerPermission('organizer', 'create_event')).toBe(true);

    expect(hasOrganizerPermission('admin', 'events')).toBe(true);
    expect(hasOrganizerPermission('admin', 'create_event')).toBe(false);
    expect(hasOrganizerPermission('admin', 'analytics')).toBe(false);

    expect(hasOrganizerPermission('sub_admin', 'scanner')).toBe(true);
    expect(hasOrganizerPermission('sub_admin', 'events')).toBe(false);

    expect(hasOrganizerPermission('gate_staff', 'dashboard')).toBe(false);
    expect(hasOrganizerPermission('gate_staff', 'scanner')).toBe(true);
    expect(hasOrganizerPermission('gate_staff', 'tickets')).toBe(true);
    expect(hasOrganizerPermission('gate_staff', 'team')).toBe(false);
  });

  it('redirects unauthenticated users from /organizer/dashboard to unified /login', async () => {
    render(
      <MemoryRouter initialEntries={['/organizer/dashboard']}>
        <Routes>
          <Route path="/login" element={<h1>Unified Login</h1>} />
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Unified Login' })).toBeInTheDocument();
  });

  it('loads 4 live KPI cards with jwt header on /organizer/dashboard when authenticated', async () => {
    window.sessionStorage.setItem(
      'tw_organizer_session_v1',
      JSON.stringify({
        user: { name: 'Spacebound Live', email: 'org@spacebound.in', role: 'organizer' },
        token: 'org-jwt-token-123',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
      })
    );

    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/organizer/dashboard')) {
        const headers = new Headers(init?.headers);
        expect(headers.get('jwt')).toBe('org-jwt-token-123');
        return new Response(
          JSON.stringify({
            revenue: 425000,
            ticketsSold: 1240,
            activeEvents: 3,
            todaysCheckIns: 318,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      if (url.includes('/event/getAll')) {
        return new Response(
          JSON.stringify({
            events: [
              {
                id: 'evt-1',
                name: 'Sunburn Arena: Martin Garrix',
                category: 'Music',
                status: 'published',
                isPublic: true,
                startDate: '2026-12-18',
                endDate: '2026-12-18',
                venueName: 'Mahalaxmi Racecourse',
                city: 'Mumbai',
                state: 'Maharashtra',
                zoneCount: 2,
                ticketsSold: 1240,
                totalCapacity: 2000,
                revenue: 425000,
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response('{}', { status: 404 });
    });

    render(
      <MemoryRouter initialEntries={['/organizer/dashboard']}>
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

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
      expect(screen.getByText('₹4,25,000')).toBeInTheDocument();
    });

    expect(screen.getByText('1,240')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('318')).toBeInTheDocument();

    // Verify exact 7 sidebar navigation items in exact order
    const navLinks = Array.from(
      document.querySelectorAll('nav[aria-label="Organizer workspace modules"] a.nav-item')
    ).map((el) => el.getAttribute('aria-label'));
    expect(navLinks).toEqual([
      'Dashboard',
      'Events',
      'Analytics',
      'Tickets',
      'Team',
      'Free Tickets',
      'Settings',
    ]);

    // Verify compact Quick Actions and Dashboard Events overview table
    expect(screen.getByRole('region', { name: 'Quick actions' })).toBeInTheDocument();
    expect(screen.getByText('Sunburn Arena: Martin Garrix')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View event/i })).toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('shows Access Denied when an Admin navigates to Organizer-only /organizer/analytics', async () => {
    window.sessionStorage.setItem(
      'tw_organizer_session_v1',
      JSON.stringify({
        user: { name: 'Event Admin', email: 'admin@spacebound.in', role: 'admin' },
        token: 'admin-jwt-456',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
      })
    );

    render(
      <MemoryRouter initialEntries={['/organizer/analytics']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { name: 'Access Denied' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Return to Dashboard' })).toHaveAttribute('href', '/organizer/dashboard');
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('translates HTTP 401 UNAUTHORIZED into Session Authorization Required with Sign in again CTA', async () => {
    window.sessionStorage.setItem(
      'tw_organizer_session_v1',
      JSON.stringify({
        user: { name: 'Org Owner', email: 'organizer@ticketwale.com', role: 'organizer' },
        token: 'expired-jwt',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
      })
    );

    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ message: 'UNAUTHORIZED' }), { status: 401 })
    );

    render(
      <MemoryRouter initialEntries={['/organizer/dashboard']}>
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

    expect(await screen.findByText('Session Authorization Required')).toBeInTheDocument();
    expect(screen.queryByText(/^UNAUTHORIZED$/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign in with Live Account/i })).toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });
});
