import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { canUseLocalPanelShortcuts, resolveEnvironmentConfig } from '../config/envConfig';
import { handleDevOrganizerRequest } from '../features/organizer/data/organizerDevFixtures';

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

function createOrganizerFixtureFetch(): typeof fetch {
  return (async (input: RequestInfo | URL, init?: RequestInit) => {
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
}

describe('Local Preview Direct-Entry Panel Shortcuts', () => {
  beforeEach(() => {
    installMemoryStorage();
  });

  it('guards local panel shortcuts so they are disabled in production builds and when a live backend is configured', () => {
    const prodEnv = resolveEnvironmentConfig({
      DEV: false,
      PROD: true,
      VITEST: false,
      VITE_ENABLE_DEV_AUTH: 'true',
      VITE_API_BASE_URL: '',
    });
    expect(canUseLocalPanelShortcuts(undefined, prodEnv)).toBe(false);

    const liveDevEnv = resolveEnvironmentConfig({
      DEV: true,
      VITEST: false,
      VITE_API_BASE_URL: 'https://api.ticketwale.example',
    });
    expect(canUseLocalPanelShortcuts(undefined, liveDevEnv)).toBe(false);

    const offlineDevEnv = resolveEnvironmentConfig({
      DEV: true,
      VITEST: false,
      VITE_ENABLE_DEV_AUTH: 'false',
      VITE_API_BASE_URL: '',
    });
    expect(canUseLocalPanelShortcuts(undefined, offlineDevEnv)).toBe(true);
    expect(canUseLocalPanelShortcuts('https://api.ticketwale.example', offlineDevEnv)).toBe(false);
  });

  it('opens all four panels directly without credentials and clears sessions cleanly on sign out', async () => {
    const orgFetch = createOrganizerFixtureFetch();
    window.history.pushState({}, '', '/login');
    render(<App initialAuthenticated={false} fetchImpl={orgFetch} />);

    // Verify all four required shortcut buttons appear on /login
    expect(await screen.findByRole('button', { name: 'Super Admin Panel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Organizer Panel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Admin' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sub_admin' })).toBeInTheDocument();

    // 1. Super Admin Panel -> /dashboard -> Sign out -> /login
    fireEvent.click(screen.getByRole('button', { name: 'Super Admin Panel' }));
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_super_admin_session_v1')).toContain('"role":"super_admin"');

    fireEvent.click(screen.getByRole('button', { name: 'Open Super Admin account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_super_admin_session_v1')).toBeNull();

    // 2. Organizer Panel -> /organizer/dashboard -> Sign out -> /login
    fireEvent.click(screen.getByRole('button', { name: 'Organizer Panel' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toContain('"role":"organizer"');
    expect(screen.getByRole('link', { name: 'Analytics' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Organizer account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toBeNull();

    // 3. Admin -> /organizer/dashboard with admin role & permissions -> Sign out -> /login
    fireEvent.click(screen.getByRole('button', { name: 'Admin' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toContain('"role":"admin"');
    expect(screen.getByRole('link', { name: 'Events' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Analytics' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Organizer account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toBeNull();

    // 4. Sub_admin -> /organizer/dashboard with sub_admin role & permissions -> Sign out -> /login
    fireEvent.click(screen.getByRole('button', { name: 'Sub_admin' }));
    expect(await screen.findByRole('heading', { name: 'Dashboard' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toContain('"role":"sub_admin"');
    expect(screen.queryByRole('link', { name: 'Events' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Open Organizer account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(window.sessionStorage.getItem('tw_organizer_session_v1')).toBeNull();
  });

  it('hides direct-entry buttons when a live backend base URL override is active', async () => {
    window.history.pushState({}, '', '/login');
    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
      />
    );

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Super Admin Panel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Organizer Panel' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sub_admin' })).not.toBeInTheDocument();
  });
});
