import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OrganizerRoutes } from '../app/organizer/OrganizerRoutes';
import { resolveEnvironmentConfig } from '../config/envConfig';
import { handleDevOrganizerRequest } from '../features/organizer/data/organizerDevFixtures';
import { organizerRequest } from '../services/organizer/organizerApiClient';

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

function createDevBackedFetch(spy: ReturnType<typeof vi.fn>): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    spy(url, init);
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
}

describe('Stage A — Dev Token Isolation & Organizer/Admin/Sub-admin/Gate Staff Dev Mode', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('never sends dev-local-* tokens to https://ticketwale.live/api even when VITE_ORGANIZER_API_BASE_URL is set', async () => {
    const devWithConfiguredUrl = resolveEnvironmentConfig({
      DEV: true,
      VITEST: false,
      VITE_ENABLE_DEV_AUTH: 'true',
      VITE_API_BASE_URL: '',
      VITE_ORGANIZER_API_BASE_URL: 'https://ticketwale.live/api',
    });

    const remoteFetchSpy = vi.fn(async () => new Response('Should not reach network', { status: 401 }));

    for (const token of [
      'dev-local-organizer-token',
      'dev-local-admin-token',
      'dev-local-sub_admin-token',
      'dev-local-gate_staff-token',
    ]) {
      const dashOutcome = await organizerRequest<Record<string, unknown>>(
        '/organizer/dashboard',
        { method: 'GET' },
        {
          token,
          fetchImpl: remoteFetchSpy as unknown as typeof fetch,
          envConfigOverride: devWithConfiguredUrl,
        }
      );
      expect(dashOutcome.ok).toBe(true);
      if (dashOutcome.ok) {
        expect(dashOutcome.data.revenue).toBe(2760000);
      }

      const eventsOutcome = await organizerRequest<Record<string, unknown>>(
        '/event/getAll',
        { method: 'GET' },
        {
          token,
          fetchImpl: remoteFetchSpy as unknown as typeof fetch,
          envConfigOverride: devWithConfiguredUrl,
        }
      );
      expect(eventsOutcome.ok).toBe(true);
    }

    expect(remoteFetchSpy).not.toHaveBeenCalled();

    // Production / non-dev build MUST reject dev-local-* tokens immediately with 401 without calling network
    const prodEnv = resolveEnvironmentConfig({
      DEV: false,
      PROD: true,
      VITEST: false,
      VITE_ENABLE_DEV_AUTH: 'true',
      VITE_ORGANIZER_API_BASE_URL: 'https://ticketwale.live/api',
    });
    const prodRejected = await organizerRequest<Record<string, unknown>>(
      '/organizer/dashboard',
      { method: 'GET' },
      {
        token: 'dev-local-sub_admin-token',
        fetchImpl: remoteFetchSpy as unknown as typeof fetch,
        envConfigOverride: prodEnv,
      }
    );
    expect(prodRejected.ok).toBe(false);
    if (!prodRejected.ok) {
      expect(prodRejected.status).toBe(401);
      expect(prodRejected.isUnauthorized).toBe(true);
    }
    expect(remoteFetchSpy).not.toHaveBeenCalled();
  });

  it('loads real KPIs and permitted pages without Session Authorization Required for Organizer, Admin, Sub Admin, and Gate Staff', async () => {
    const roles: Array<{
      role: 'organizer' | 'admin' | 'sub_admin' | 'gate_staff';
      entry: string;
      expectedHeading: string;
    }> = [
      { role: 'organizer', entry: '/organizer/dashboard', expectedHeading: 'Dashboard' },
      { role: 'admin', entry: '/organizer/dashboard', expectedHeading: 'Dashboard' },
      { role: 'sub_admin', entry: '/organizer/dashboard', expectedHeading: 'Dashboard' },
      { role: 'gate_staff', entry: '/organizer/scanner', expectedHeading: 'Gate Scanner & Verification' },
    ];

    for (const spec of roles) {
      window.sessionStorage.setItem(
        'tw_organizer_session_v1',
        JSON.stringify({
          user: { name: spec.role, email: `${spec.role}@ticketwale.com`, role: spec.role },
          token: `stage-a-sim-${spec.role}-jwt`,
          rememberMe: false,
          signedInAt: new Date().toISOString(),
        })
      );

      const spy = vi.fn();
      const { unmount } = render(
        <MemoryRouter initialEntries={[spec.entry]}>
          <Routes>
            <Route
              path="/organizer/*"
              element={<OrganizerRoutes fetchImpl={createDevBackedFetch(spy)} />}
            />
          </Routes>
        </MemoryRouter>
      );

      expect(await screen.findByRole('heading', { name: spec.expectedHeading })).toBeInTheDocument();
      expect(screen.queryByText('Session Authorization Required')).not.toBeInTheDocument();

      if (spec.role !== 'gate_staff') {
        expect(await screen.findByText('₹27,60,000')).toBeInTheDocument();
        expect(screen.getByText('1,840')).toBeInTheDocument();
      }
      unmount();
    }
  });

  it('supports Event search & dev fixture persistence across Organizer routes', async () => {
    window.sessionStorage.setItem(
      'tw_organizer_session_v1',
      JSON.stringify({
        user: { name: 'Organizer User', email: 'organizer@ticketwale.com', role: 'organizer' },
        token: 'stage-a-sim-organizer-jwt',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
      })
    );

    const spy = vi.fn();
    render(
      <MemoryRouter initialEntries={['/organizer/events']}>
        <Routes>
          <Route path="/organizer/*" element={<OrganizerRoutes fetchImpl={createDevBackedFetch(spy)} />} />
        </Routes>
      </MemoryRouter>
    );

    expect(await screen.findByText('Sunburn Arena: Martin Garrix')).toBeInTheDocument();
    expect(screen.queryByText('Session Authorization Required')).not.toBeInTheDocument();

    const searchInput = screen.getByPlaceholderText(/Search events/i);
    fireEvent.change(searchInput, { target: { value: 'Echoes' } });
    await waitFor(() => {
      expect(screen.getByText('Echoes of Earth: Goa Edition')).toBeInTheDocument();
      expect(screen.queryByText('Sunburn Arena: Martin Garrix')).not.toBeInTheDocument();
    });
  });
});
