import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthProvider, getStoredSuperAdminToken, useAuth } from '../auth/AuthContext';
import { performLoginRequest } from '../auth/authHelpers';
import { resolveEnvironmentConfig } from '../config/envConfig';
import { fetchDashboardSnapshot } from '../data/dashboardAdapter';
import { DEFAULT_FILTERS } from '../components/ui/FilterBar';
import { fetchApiResource, mutateApiResource } from '../services/apiClient';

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

function SuperAdminTokenHarness({
  baseUrl,
  fetchMock,
}: {
  baseUrl: string;
  fetchMock: typeof fetch;
}) {
  const { login, logout, token, isAuthenticated } = useAuth();
  return (
    <div>
      <span data-testid="auth-state">{isAuthenticated ? 'yes' : 'no'}</span>
      <span data-testid="ctx-token">{token ?? 'none'}</span>
      <button
        type="button"
        onClick={() =>
          void login({
            email: 'owner@ticketwale.com',
            password: 'LivePassword!9',
            rememberMe: true,
            baseUrlOverride: baseUrl,
            fetchImpl: fetchMock,
          })
        }
      >
        Trigger Live Login
      </button>
      <button type="button" onClick={() => logout()}>
        Trigger Logout
      </button>
    </div>
  );
}

describe('Stage B — Live Organizer Login & Super Admin Token Persistence + Auth Headers', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('persists live Super Admin JWT token cleanly and attaches Authorization header on reads, dashboard, and mutations', async () => {
    const authHeadersSeen: Array<string | null> = [];
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const headers = new Headers(init?.headers);
      if (url.endsWith('/api/super-admin/auth/login')) {
        return new Response(
          JSON.stringify({ role: 'SUPER_ADMIN', token: 'live-sa-jwt-999' }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      authHeadersSeen.push(headers.get('Authorization'));
      return new Response(JSON.stringify({ ok: true, items: [] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    });

    const { unmount } = render(
      <MemoryRouter>
        <AuthProvider initialAuthenticated={false}>
          <Routes>
            <Route
              path="*"
              element={
                <SuperAdminTokenHarness
                  baseUrl="https://api.ticketwale.test"
                  fetchMock={fetchMock as unknown as typeof fetch}
                />
              }
            />
          </Routes>
        </AuthProvider>
      </MemoryRouter>
    );

    screen.getByRole('button', { name: 'Trigger Live Login' }).click();

    await waitFor(() => {
      expect(screen.getByTestId('auth-state')).toHaveTextContent('yes');
      expect(screen.getByTestId('ctx-token')).toHaveTextContent('live-sa-jwt-999');
    });

    // Stored safely in localStorage when rememberMe=true, never storing password
    const saved = window.localStorage.getItem('tw_super_admin_session_v1') ?? '';
    expect(saved).toContain('live-sa-jwt-999');
    expect(saved).not.toContain('LivePassword!9');
    expect(getStoredSuperAdminToken()).toBe('live-sa-jwt-999');

    // Simulating page refresh / remount restores token
    unmount();
    render(
      <AuthProvider>
        <SuperAdminTokenHarness
          baseUrl="https://api.ticketwale.test"
          fetchMock={fetchMock as unknown as typeof fetch}
        />
      </AuthProvider>
    );
    expect(screen.getByTestId('ctx-token')).toHaveTextContent('live-sa-jwt-999');

    // Reads, dashboard fetches, and mutations attach Bearer token automatically
    await fetchApiResource('/api/super-admin/dashboard/orders', {}, undefined, {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    await mutateApiResource('/api/super-admin/alerts/ALT-1', 'PATCH', { status: 'resolved' }, undefined, {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });
    await fetchDashboardSnapshot(DEFAULT_FILTERS, 'super_admin', {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: fetchMock as unknown as typeof fetch,
    });

    expect(authHeadersSeen.length).toBeGreaterThanOrEqual(3);
    expect(authHeadersSeen.every((h) => h === 'Bearer live-sa-jwt-999')).toBe(true);

    screen.getByRole('button', { name: 'Trigger Logout' }).click();
    expect(getStoredSuperAdminToken()).toBeNull();
  });

  it('blocks stale dev-local-* tokens from hitting live Super Admin endpoints and surfaces 401/403 cleanly', async () => {
    window.sessionStorage.setItem(
      'tw_super_admin_session_v1',
      JSON.stringify({
        email: 'dev@ticketwale.test',
        role: 'super_admin',
        rememberMe: false,
        signedInAt: new Date().toISOString(),
        token: 'dev-local-super_admin-token',
      })
    );

    const mockFetch = vi.fn(async () => new Response('{}', { status: 401 }));
    const blockedRead = await fetchApiResource('/api/super-admin/dashboard/orders', {}, undefined, {
      baseUrl: 'https://api.ticketwale.test',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(blockedRead.status).toBe('error');
    if (blockedRead.status === 'error') {
      expect(blockedRead.isUnauthorized).toBe(true);
    }
    expect(mockFetch).not.toHaveBeenCalled();

    // Real backend 401 translates cleanly when using live token
    const unauthRes = await fetchApiResource('/api/super-admin/dashboard/orders', {}, undefined, {
      baseUrl: 'https://api.ticketwale.test',
      token: 'expired-real-jwt',
      fetchImpl: mockFetch as unknown as typeof fetch,
    });
    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(unauthRes.status).toBe('error');
    if (unauthRes.status === 'error') {
      expect(unauthRes.isUnauthorized).toBe(true);
      expect(unauthRes.message).toContain('HTTP 401');
    }
  });

  it('authenticates live Organizer/Sub-admin accounts via ${organizerApiBaseUrl}/auth/login and prevents Super Admin escalation', async () => {
    const orgOnlyEnv = resolveEnvironmentConfig({
      DEV: false,
      PROD: true,
      VITEST: false,
      VITE_API_BASE_URL: '',
      VITE_ORGANIZER_API_BASE_URL: 'https://ticketwale.live/api',
    });

    const orgFetch = vi.fn(async (input: RequestInfo | URL) => {
      expect(String(input)).toBe('https://ticketwale.live/api/auth/login');
      return new Response(
        JSON.stringify({ data: { role: 'SUB_ADMIN', jwt: 'real-org-jwt-555', name: 'Kabir' } }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    const subAdminRes = await performLoginRequest({
      email: 'subadmin@partner.in',
      password: 'PartnerPassword!1',
      rememberMe: false,
      envConfigOverride: orgOnlyEnv,
      fetchImpl: orgFetch as unknown as typeof fetch,
    });

    expect(subAdminRes.ok).toBe(true);
    expect(subAdminRes.token).toBe('real-org-jwt-555');
    expect(subAdminRes.resolved?.ecosystem).toBe('organizer');
    if (subAdminRes.resolved?.ecosystem === 'organizer') {
      expect(subAdminRes.resolved.destination).toBe('/organizer/dashboard');
    }

    // Organizer login endpoint must NEVER grant Super Admin privileges
    const escalateFetch = vi.fn(async () =>
      new Response(JSON.stringify({ role: 'SUPER_ADMIN', token: 'forged' }), { status: 200 })
    );
    const blockedEsc = await performLoginRequest({
      email: 'attacker@partner.in',
      password: 'PartnerPassword!1',
      rememberMe: false,
      envConfigOverride: orgOnlyEnv,
      fetchImpl: escalateFetch as unknown as typeof fetch,
    });

    expect(blockedEsc.ok).toBe(false);
    expect(blockedEsc.message).toMatch(/cannot elevate to Super Admin/i);
  });
});
