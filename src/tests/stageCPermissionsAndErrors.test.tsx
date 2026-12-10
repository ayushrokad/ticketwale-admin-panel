import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';
import { OrganizerAuthProvider } from '../features/organizer/auth/OrganizerAuthContext';
import { handleDevOrganizerRequest } from '../features/organizer/data/organizerDevFixtures';
import { ScannerPage } from '../features/organizer/scanner/ScannerPage';
import { ZonesSection } from '../features/organizer/zones/ZonesSection';

function installMemoryStorage() {
  const localMap = new Map<string, string>();
  const sessionMap = new Map<string, string>();
  Object.defineProperty(window, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => localMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        localMap.set(k, v);
      },
      removeItem: (k: string) => {
        localMap.delete(k);
      },
      clear: () => localMap.clear(),
    },
  });
  Object.defineProperty(window, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => sessionMap.get(k) ?? null,
      setItem: (k: string, v: string) => {
        sessionMap.set(k, v);
      },
      removeItem: (k: string) => {
        sessionMap.delete(k);
      },
      clear: () => sessionMap.clear(),
    },
  });
}

describe('Stage C — Sub Admin Assignments Permissions & Shared 401 Error Alerts', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('allows sub_admin to load Staff Assignments and Create Assignment without calling /event/getAll', async () => {
    window.sessionStorage.setItem(
      'tw_organizer_session_v1',
      JSON.stringify({
        user: {
          id: 'org-sub-01',
          name: 'Sub Admin Ops',
          email: 'sub_admin@ticketwale.com',
          role: 'sub_admin',
        },
        token: 'stage-c-sub-admin-jwt',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
      })
    );

    const calledUrls: string[] = [];
    const fetchMock: typeof fetch = (async (input, init) => {
      const url = String(input);
      calledUrls.push(url);
      if (url.includes('/event/getAll')) {
        return new Response(JSON.stringify({ message: 'Forbidden: sub_admin lacks events permission' }), {
          status: 403,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const apiIdx = url.indexOf('/api/');
      const path = apiIdx >= 0 ? url.slice(apiIdx + 4) : url;
      const outcome = handleDevOrganizerRequest(path, init ?? { method: 'GET' });
      return new Response(
        JSON.stringify(outcome.ok ? outcome.data : { message: outcome.message }),
        {
          status: outcome.ok ? 200 : outcome.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }) as typeof fetch;

    const firstRender = render(
      <MemoryRouter initialEntries={['/organizer/assignments']}>
        <Routes>
          <Route path="/organizer/*" element={<OrganizerRoutes fetchImpl={fetchMock} />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Staff Assignments' })).toBeInTheDocument();
      expect(screen.getAllByText('Devika Nair').length).toBeGreaterThanOrEqual(1);
    });
    expect(screen.queryByText('Unable to Load Staff Assignments')).not.toBeInTheDocument();
    expect(calledUrls.some((u) => u.includes('/event/getAll'))).toBe(false);

    firstRender.unmount();

    render(
      <MemoryRouter initialEntries={['/organizer/assignments/create']}>
        <Routes>
          <Route path="/organizer/*" element={<OrganizerRoutes fetchImpl={fetchMock} />} />
        </Routes>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Assign Gate Staff to Event')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Assign Gate Staff' })).toBeEnabled();
    });
    expect(screen.queryByText('Unable to Load Roster Data')).not.toBeInTheDocument();
    expect(calledUrls.some((u) => u.includes('/event/getAll'))).toBe(false);
  });

  it('renders OrganizerStatusAlert with Retry and Sign in action when ZonesSection receives HTTP 401 and recovers on retry', async () => {
    let attempt = 0;
    const fetchMock: typeof fetch = (async (input, init) => {
      attempt += 1;
      if (attempt === 1) {
        return new Response(JSON.stringify({ message: 'Token expired' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const url = String(input);
      const apiIdx = url.indexOf('/api/');
      const path = apiIdx >= 0 ? url.slice(apiIdx + 4) : url;
      const outcome = handleDevOrganizerRequest(path, init ?? { method: 'GET' });
      return new Response(
        JSON.stringify(outcome.ok ? outcome.data : { message: outcome.message }),
        {
          status: outcome.ok ? 200 : outcome.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }) as typeof fetch;

    render(
      <MemoryRouter>
        <OrganizerAuthProvider
          initialUser={{
            id: 'org-1',
            name: 'Organizer Owner',
            email: 'organizer@ticketwale.com',
            role: 'organizer',
          }}
          initialToken="stage-c-org-jwt"
        >
          <ZonesSection eventId="evt-dev-101" baseUrlOverride="https://ticketwale.live/api" fetchImpl={fetchMock} />
        </OrganizerAuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Session Authorization Required')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Sign in with Live Account' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.queryByText('Session Authorization Required')).not.toBeInTheDocument();
      expect(screen.getByText('VIP Deck')).toBeInTheDocument();
    });
  });

  it('surfaces assignment load errors and 401 recovery inside ScannerPage instead of failing silently', async () => {
    let attempt = 0;
    const fetchMock: typeof fetch = (async (input, init) => {
      attempt += 1;
      if (attempt === 1) {
        return new Response(JSON.stringify({ message: 'Unauthorized gate session' }), {
          status: 401,
          headers: { 'Content-Type': 'application/json' },
        });
      }
      const url = String(input);
      const apiIdx = url.indexOf('/api/');
      const path = apiIdx >= 0 ? url.slice(apiIdx + 4) : url;
      const outcome = handleDevOrganizerRequest(path, init ?? { method: 'GET' });
      return new Response(
        JSON.stringify(outcome.ok ? outcome.data : { message: outcome.message }),
        {
          status: outcome.ok ? 200 : outcome.status,
          headers: { 'Content-Type': 'application/json' },
        }
      );
    }) as typeof fetch;

    render(
      <MemoryRouter>
        <OrganizerAuthProvider
          initialUser={{
            id: 'mem-3',
            name: 'Devika Nair',
            email: 'staff@ticketwale.com',
            role: 'gate_staff',
          }}
          initialToken="stage-c-staff-jwt"
        >
          <ScannerPage baseUrlOverride="https://ticketwale.live/api" fetchImpl={fetchMock} />
        </OrganizerAuthProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(screen.getByText('Session Authorization Required')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));

    await waitFor(() => {
      expect(screen.queryByText('Session Authorization Required')).not.toBeInTheDocument();
      expect(screen.getByText('Assigned Event Context')).toBeInTheDocument();
    });
  });
});
