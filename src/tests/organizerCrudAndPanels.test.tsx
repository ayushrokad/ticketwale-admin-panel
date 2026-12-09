import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { App } from '../App';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';
import { resolveBackendRole } from '../auth/RoleResolver';
import { resolveModuleStatus } from '../config/statusRegistry';
import { canManageMemberRole, hasOrganizerPermission } from '../features/organizer/auth/organizerPermissions';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function setOrganizerSession(
  role: 'organizer' | 'admin' | 'sub_admin' | 'gate_staff',
  email = `${role}@ticketwale.com`
) {
  window.sessionStorage.setItem(
    'tw_organizer_session_v1',
    JSON.stringify({
      user: { name: `Test ${role}`, email, role },
      token: `jwt-${role}`,
      rememberMe: false,
      signedInAt: new Date().toISOString(),
    })
  );
}

describe('Ticketwale Cross-Panel Security, Dedicated CRUD Pages & Data Consistency', () => {
  it('fails closed on missing or unknown roles without defaulting to super_admin or organizer', async () => {
    expect(resolveBackendRole('')).toEqual({ ecosystem: 'unsupported', rawRole: '' });
    expect(resolveBackendRole(undefined)).toEqual({ ecosystem: 'unsupported', rawRole: '' });
    expect(resolveBackendRole('CUSTOMER')).toEqual({ ecosystem: 'unsupported', rawRole: 'CUSTOMER' });
    expect(canManageMemberRole('organizer', 'admin')).toBe(true);
    expect(canManageMemberRole('admin', 'admin')).toBe(false);
    expect(canManageMemberRole('sub_admin', 'admin')).toBe(false);
    expect(hasOrganizerPermission('sub_admin', 'assignments')).toBe(true);

    const missingRoleFetch: typeof fetch = async () => jsonRes({ ok: true, token: 'tok-missing-role' }, 200);
    window.history.pushState({}, '', '/login');
    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
        fetchImpl={missingRoleFetch}
      />
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'someone@ticketwale.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Abcd@123' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByText(/unrecognized account role/i)).toBeInTheDocument();
  });

  it('normalizes ticket used/expired statuses without falling back to raw lowercase gate labels', () => {
    expect(resolveModuleStatus('ticket', 'used')).toMatchObject({ label: 'Checked In', tone: 'success' });
    expect(resolveModuleStatus('ticket', 'expired')).toMatchObject({ label: 'Expired', tone: 'danger' });
    expect(resolveModuleStatus('ticket', 'partially_returned')).toMatchObject({
      label: 'Partially Returned',
      tone: 'orange',
    });
  });

  it('preserves existing event status on Edit Event instead of clobbering to draft and locks form when bookings started', async () => {
    setOrganizerSession('organizer');
    const savedPayloads: Array<Record<string, unknown>> = [];
    const preBookingFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/event/getOne/evt-live')) {
        return jsonRes({
          event: {
            id: 'evt-live',
            name: 'Live Unbooked Concert',
            description: 'Existing description',
            category: 'Music',
            status: 'published',
            isPublic: true,
            startDate: '2027-06-10T18:00',
            endDate: '2027-06-10T23:00',
            bookingStartDate: '2027-05-01T10:00',
            bookingEndDate: '2027-06-10T17:00',
            venueName: 'NSCI Dome',
            city: 'Mumbai',
            state: 'Maharashtra',
            refundable: true,
            ticketsSold: 0,
          },
        });
      }
      if (url.includes('/zone/getAll/evt-live')) {
        return jsonRes({ zones: [] });
      }
      if (url.includes('/event/update/evt-live')) {
        savedPayloads.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
        return jsonRes({ data: { id: 'evt-live', ...savedPayloads[savedPayloads.length - 1] } });
      }
      return jsonRes({});
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/organizer/events/evt-live/edit']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={preBookingFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByDisplayValue('Live Unbooked Concert')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Save Event Changes/i }));

    await waitFor(() => {
      expect(savedPayloads.length).toBeGreaterThan(0);
    });
    expect(savedPayloads[0]?.status).toBe('published');
    expect(savedPayloads[0]?.isPublic).toBe(true);
    unmount();

    // Direct URL access after bookings have started must lock the form cleanly
    const soldBookingFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/event/getOne/evt-sold')) {
        return jsonRes({
          event: {
            id: 'evt-sold',
            name: 'Sold Out Arena',
            category: 'Music',
            status: 'ongoing',
            isPublic: true,
            startDate: '2026-12-10T18:00',
            endDate: '2026-12-10T23:00',
            venueName: 'Mahalaxmi',
            ticketsSold: 25,
          },
        });
      }
      if (url.includes('/zone/getAll/evt-sold')) {
        return jsonRes({ zones: [{ id: 'z1', eventId: 'evt-sold', name: 'VIP', totalCapacity: 100, ticketsSold: 25, availableTickets: 75, ticketsOnHold: 0, categories: [] }] });
      }
      return jsonRes({});
    };

    render(
      <MemoryRouter initialEntries={['/organizer/events/evt-sold/edit']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={soldBookingFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Event Editing Locked/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Save Event Changes/i })).not.toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('opens dedicated Create Zone page with personsPerTicket, category sum validation, and unsaved changes guard', async () => {
    setOrganizerSession('admin');
    const createdZones: Array<Record<string, unknown>> = [];
    const zoneFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/event/getOne/evt-2')) {
        return jsonRes({
          event: {
            id: 'evt-2',
            name: 'Comedy Night',
            category: 'Comedy',
            status: 'draft',
            startDate: '2027-07-01',
            endDate: '2027-07-01',
            venueName: 'Habitat',
            bookingStartDate: '2027-06-25',
            ticketsSold: 0,
          },
        });
      }
      if (url.includes('/zone/getAll/evt-2')) {
        return jsonRes({ zones: [] });
      }
      if (url.includes('/zone/create')) {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        createdZones.push(parsed);
        return jsonRes({ data: { id: 'zn-new', ...parsed } });
      }
      return jsonRes({});
    };

    render(
      <MemoryRouter initialEntries={['/organizer/events/evt-2/zones/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={zoneFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Create Zone & Ticket Categories' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Zone Name/i), { target: { value: 'Front Row Lounge' } });
    fireEvent.change(screen.getByLabelText(/Persons \/ Ticket/i), { target: { value: '2' } });

    // Clicking Cancel when dirty prompts confirmation before discarding
    fireEvent.click(screen.getByRole('button', { name: /^Cancel$/i }));
    expect(await screen.findByText(/Discard unsaved zone changes\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: /^Cancel$/i }).slice(-1)[0]);

    // Over-allocating category quantities fails validation
    fireEvent.change(screen.getByLabelText(/Total Zone Capacity/i), { target: { value: '50' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Zone/i }));
    expect(await screen.findByText(/Combined ticket category quantities \(100\) exceed zone capacity \(50\)/i)).toBeInTheDocument();

    // Fixing capacity submits payload cleanly back to parent Event Details
    fireEvent.change(screen.getByLabelText(/Total Zone Capacity/i), { target: { value: '120' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Zone/i }));

    await waitFor(() => {
      expect(createdZones.length).toBeGreaterThan(0);
    });
    expect(createdZones[0]?.eventId).toBe('evt-2');
    expect(createdZones[0]?.name).toBe('Front Row Lounge');
    const cats = createdZones[0]?.categories as Array<{ personsPerTicket: number }>;
    expect(cats[0].personsPerTicket).toBe(2);
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('requires ConfirmDialog before removing Staff Assignments and enforces Create Assignment & Team workflows for Sub Admin', async () => {
    setOrganizerSession('sub_admin');
    let removedId = '';
    const subAdminFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes('/event/getAll')) {
        return jsonRes({ events: [{ id: 'evt-1', name: 'Sunburn Arena', category: 'Music', status: 'ongoing', startDate: '2026-12-18', endDate: '2026-12-18', venueName: 'Mumbai' }] });
      }
      if (url.includes('/event/getAssign')) {
        return jsonRes({ assignments: [{ assignmentId: 'asg-99', eventId: 'evt-1', eventName: 'Sunburn Arena', staffId: 'staff-1', staffName: 'Devika Nair', role: 'gate_staff' }] });
      }
      if (url.includes('/event/deleteAssign/asg-99')) {
        removedId = 'asg-99';
        return jsonRes({ ok: true });
      }
      if (url.includes('/organizer/dashboard')) {
        return jsonRes({ revenue: 0, ticketsSold: 0, activeEvents: 1, todaysCheckIns: 12 });
      }
      return jsonRes({});
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/organizer/assignments']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={subAdminFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Devika Nair')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Remove/i }));
    // Must NOT delete immediately before dialog confirmation
    expect(removedId).toBe('');
    expect(await screen.findByText(/Remove Gate Staff Assignment\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Remove Assignment/i }));

    await waitFor(() => {
      expect(removedId).toBe('asg-99');
    });
    unmount();

    // Verify Sub Admin Dashboard shows operational shortcuts instead of misleading empty events notice
    render(
      <MemoryRouter initialEntries={['/organizer/dashboard']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={subAdminFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: /Gate & Allocation Operations/i })).toBeInTheDocument();
    expect(screen.queryByText(/No recent events/i)).not.toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('prevents over-allocating complimentary passes on dedicated allocation page, sends optional category/notes, blocks sub_admin create, and executes partial return with confirmation', async () => {
    setOrganizerSession('organizer');
    const allocatedPayloads: Array<Record<string, unknown>> = [];
    const returnedPayloads: Array<Record<string, unknown>> = [];

    const compFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/event/getAll')) {
        return jsonRes({ events: [{ id: 'evt-1', name: 'Sunburn Arena', category: 'Music', status: 'ongoing', startDate: '2026-12-18', endDate: '2026-12-18', venueName: 'Mumbai' }] });
      }
      if (url.includes('/zone/getAll/evt-1')) {
        return jsonRes({
          zones: [
            {
              id: 'zn-1',
              eventId: 'evt-1',
              name: 'VIP Deck',
              totalCapacity: 50,
              ticketsSold: 30,
              availableTickets: 20,
              ticketsOnHold: 0,
              categories: [{ name: 'Sponsor Hospitality', ticketType: 'VIP', price: 0, personsPerTicket: 1, totalQuantity: 20 }],
            },
          ],
        });
      }
      if (url.includes('/auth/getAllSub')) {
        return jsonRes({ users: [{ id: 'm-1', name: 'Kabir Shah', email: 'sub_admin@ticketwale.com', phone: '9820445566', role: 'sub_admin', status: 'active' }] });
      }
      if (url.includes('/organizer/complimentary/allocate')) {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        allocatedPayloads.push(parsed);
        return jsonRes({ allocation: { id: 'c-new', ...parsed, returnedQuantity: 0, status: 'assigned', createdAt: new Date().toISOString() } });
      }
      if (url.includes('/organizer/complimentary/c-edit')) {
        return jsonRes({
          allocation: {
            id: 'c-edit',
            eventId: 'evt-1',
            eventName: 'Sunburn Arena',
            zoneId: 'zn-1',
            zoneName: 'VIP Deck',
            categoryName: 'Sponsor Hospitality',
            recipientEmail: 'sub_admin@ticketwale.com',
            recipientName: 'Kabir Shah',
            recipientRole: 'sub_admin',
            quantity: 10,
            returnedQuantity: 0,
            status: 'assigned',
            createdAt: '2026-12-01T00:00:00Z',
          },
        });
      }
      if (url.includes('/organizer/complimentary/return/c-edit')) {
        returnedPayloads.push(JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>);
        return jsonRes({ allocation: { id: 'c-edit', returnedQuantity: 4, status: 'partially_returned' } });
      }
      return jsonRes({});
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/organizer/tickets/allocations/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={compFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Available for allocation: 20/i)).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Pass Quantity/i), { target: { value: '15' } });
    fireEvent.change(screen.getByLabelText(/Allocation Notes/i), { target: { value: 'Media partner batch' } });
    fireEvent.click(screen.getByRole('button', { name: /Assign Complimentary Passes/i }));

    await waitFor(() => {
      expect(allocatedPayloads.length).toBeGreaterThan(0);
    });
    expect(allocatedPayloads[0]?.quantity).toBe(15);
    expect(allocatedPayloads[0]?.recipientEmail).toBe('sub_admin@ticketwale.com');
    expect(allocatedPayloads[0]?.categoryName).toBe('Sponsor Hospitality');
    expect(allocatedPayloads[0]?.notes).toBe('Media partner batch');
    unmount();

    // Dedicated Edit / Partial Return page (also verifying destructive-outline class on Revert trigger)
    const { unmount: unmountEdit } = render(
      <MemoryRouter initialEntries={['/organizer/tickets/allocations/c-edit/edit']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={compFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Manage Complimentary Allocation' })).toBeInTheDocument();
    const revertBtn = screen.getByRole('button', { name: /Revert Entire Remaining Balance/i });
    expect(revertBtn).toHaveClass('tw-btn-destructive-outline');

    fireEvent.change(screen.getByLabelText(/Quantity to Return/i), { target: { value: '4' } });
    fireEvent.click(screen.getByRole('button', { name: /Return Specified Quantity/i }));
    expect(await screen.findByText(/Confirm Complimentary Return\?/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Return Passes/i }));

    await waitFor(() => {
      expect(returnedPayloads[0]).toEqual({ quantity: 4, mode: 'return' });
    });
    unmountEdit();

    // Sub Admin visiting /allocations/create directly is cleanly gated
    setOrganizerSession('sub_admin', 'sub_admin@ticketwale.com');
    render(
      <MemoryRouter initialEntries={['/organizer/tickets/allocations/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={
              <OrganizerRoutes
                baseUrlOverride="https://ticketwale.live/api"
                fetchImpl={compFetch}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    );
    expect(await screen.findByText('Allocation Permission Required')).toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });

  it('enforces Admin peer protection on Manage Member page and creates team members on dedicated page', async () => {
    setOrganizerSession('admin');
    const createdMembers: Array<Record<string, unknown>> = [];
    const teamFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      if (url.includes('/auth/createSub')) {
        const parsed = JSON.parse(String(init?.body ?? '{}')) as Record<string, unknown>;
        createdMembers.push(parsed);
        return jsonRes({ data: { id: 'm-new', ...parsed, status: 'active' } });
      }
      if (url.includes('/auth/getById/m-peer')) {
        return jsonRes({ user: { id: 'm-peer', name: 'Peer Admin', email: 'peer@ticketwale.com', phone: '9876543211', role: 'admin', status: 'active' } });
      }
      return jsonRes({});
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/organizer/staff/workspace/create']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" fetchImpl={teamFetch} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Add Team Member' })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Neha Singh' } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: 'neha@ticketwale.com' } });
    fireEvent.change(screen.getByLabelText(/Indian Mobile/i), { target: { value: '9876543210' } });
    fireEvent.change(screen.getByPlaceholderText('Enter password'), { target: { value: 'Pass@1234' } });
    fireEvent.change(screen.getByPlaceholderText('Re-enter password'), { target: { value: 'Pass@1234' } });
    fireEvent.click(screen.getByRole('button', { name: /Create Member Account/i }));

    await waitFor(() => {
      expect(createdMembers.length).toBeGreaterThan(0);
    });
    expect(createdMembers[0]?.role).toBe('sub_admin');
    unmount();

    // Admin inspecting another Admin cannot modify or delete peer account
    render(
      <MemoryRouter initialEntries={['/organizer/staff/workspace/m-peer']}>
        <Routes>
          <Route
            path="/organizer/*"
            element={<OrganizerRoutes baseUrlOverride="https://ticketwale.live/api" fetchImpl={teamFetch} />}
          />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText(/does not have hierarchical authority/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Delete Member Account/i })).not.toBeInTheDocument();
    window.sessionStorage.removeItem('tw_organizer_session_v1');
  });
});
