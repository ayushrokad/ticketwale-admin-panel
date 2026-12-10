import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Ticketwale Unified Portal Login Page & Auth Flow', () => {
  beforeEach(() => {
    const localMap = new Map<string, string>();
    const sessionMap = new Map<string, string>();
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => localMap.get(k) ?? null,
        setItem: (k: string, v: string) => { localMap.set(k, v); },
        removeItem: (k: string) => { localMap.delete(k); },
        clear: () => localMap.clear(),
      },
    });
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      value: {
        getItem: (k: string) => sessionMap.get(k) ?? null,
        setItem: (k: string, v: string) => { sessionMap.set(k, v); },
        removeItem: (k: string) => { sessionMap.delete(k); },
        clear: () => sessionMap.clear(),
      },
    });
  });

  it('renders minimal centered light login UI, email-only fields, zero split-screen or operational clutter, and Request access dialog', async () => {
    window.history.pushState({}, '', '/organizations');
    const { container, unmount } = render(<App initialAuthenticated={false} />);

    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to continue to your Ticketwale workspace.')).toBeInTheDocument();
    expect(screen.getByAltText('Ticketwale')).toHaveAttribute('src', '/assets/brand/ticketwale-logo-dark.png');

    expect(container.querySelector('.auth-minimal-shell')).not.toBeNull();
    expect(container.querySelector('.auth-minimal-card')).not.toBeNull();
    expect(container.querySelector('.auth-split-shell')).toBeNull();
    expect(container.querySelector('.auth-brand-pane')).toBeNull();
    expect(container.querySelector('.auth-ops-visual')).toBeNull();
    expect(screen.queryByText(/One platform\. Every event\./i)).not.toBeInTheDocument();

    expect(screen.getByLabelText(/Email address/i)).toHaveAttribute('type', 'email');
    expect(screen.getByPlaceholderText('Enter your email address')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your password')).toBeInTheDocument();
    expect(screen.getByText('Authorized Ticketwale organizers and staff')).toBeInTheDocument();

    // Never expose role selector, public registration, SSO, or unimplemented Forgot password links
    expect(screen.queryByRole('link', { name: /Sign up|Forgot password/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: /Role/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /SSO/i })).not.toBeInTheDocument();

    // Request access opens authorized provisioning modal cleanly without fake public signup
    fireEvent.click(screen.getByRole('button', { name: 'Request access' }));
    expect(await screen.findByText('Request Workspace Access')).toBeInTheDocument();
    expect(screen.getByText(/Public self-registration is disabled/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Understood' }));
    await waitFor(() => {
      expect(screen.queryByText('Request Workspace Access')).not.toBeInTheDocument();
    });
    unmount();

    window.history.pushState({}, '', '/login');
    render(<App initialAuthenticated />);
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
  });

  it('validates empty/invalid email & password and toggles password visibility accessibly', async () => {
    window.history.pushState({}, '', '/login');
    render(<App initialAuthenticated={false} />);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(screen.getByText('Email address is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/Email address/i);
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();

    const pwInput = screen.getByPlaceholderText('Enter your password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(pwInput.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('handles unavailable service, anti-enumeration 401, rememberMe storage persistence, and logout cleanup', async () => {
    window.history.pushState({}, '', '/login');
    const { unmount } = render(<App initialAuthenticated={false} />);
    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Secret123!' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(await screen.findByText('Authentication service unavailable')).toBeInTheDocument();
    unmount();

    let mode: 'fail401' | 'success' = 'fail401';
    const mockFetch = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input).includes('/api/super-admin/auth/login')) {
        if (mode === 'fail401') {
          return jsonRes({ message: 'No user found for email admin@ticketwale.in' }, 401);
        }
        return jsonRes({ role: 'super_admin' }, 200);
      }
      return jsonRes({}, 501);
    });

    window.history.pushState({}, '', '/login');
    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
        fetchImpl={mockFetch as unknown as typeof fetch}
      />
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'WrongPass' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByText('Sign-in failed')).toBeInTheDocument();
    // Anti-enumeration: never echo whether account exists or does not exist
    expect(screen.getByText('Invalid email or password.')).toBeInTheDocument();
    expect(screen.queryByText(/No user found/i)).not.toBeInTheDocument();

    // Button restored after failure; now sign in with Remember me unchecked -> sessionStorage only
    mode = 'success';
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'CorrectPass!' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
    expect(window.localStorage.getItem('tw_super_admin_session_v1')).toBeNull();
    const sessionRaw = window.sessionStorage.getItem('tw_super_admin_session_v1') ?? '';
    expect(sessionRaw).toContain('admin@ticketwale.in');
    expect(sessionRaw).not.toContain('CorrectPass!');

    // Sign out, then verify Remember me checked -> localStorage without plaintext password
    fireEvent.click(screen.getByRole('button', { name: 'Open Super Admin account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    });
    expect(window.sessionStorage.getItem('tw_super_admin_session_v1')).toBeNull();

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'RememberedPass!' } });
    fireEvent.click(screen.getByRole('checkbox', { name: 'Remember me' }));
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
    const localRaw = window.localStorage.getItem('tw_super_admin_session_v1') ?? '';
    expect(localRaw).toContain('admin@ticketwale.in');
    expect(localRaw).not.toContain('RememberedPass!');
  });

  it('handles suspended accounts, network errors, expired sessions, and prevents duplicate submit during loading', async () => {
    window.history.pushState({}, '', '/login?session=expired');
    let resolveDelayed!: (res: Response) => void;
    let callCount = 0;

    const edgeFetch = vi.fn(
      (input: RequestInfo | URL) =>
        new Promise<Response>((resolve, reject) => {
          if (!String(input).includes('/api/super-admin/auth/login')) {
            resolve(jsonRes({}, 200));
            return;
          }
          callCount += 1;
          if (callCount === 1) {
            resolveDelayed = resolve;
            return;
          }
          if (callCount === 2) {
            reject(new TypeError('Failed to fetch'));
            return;
          }
          resolve(jsonRes({ status: 'suspended', role: 'ORGANIZER', token: 'tok' }, 200));
        })
    );

    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
        fetchImpl={edgeFetch as unknown as typeof fetch}
      />
    );

    // Displays expired session banner on entry
    expect(await screen.findByText('Session expired')).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'org@ticketwale.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Secret123!' } });

    const submitBtn = screen.getByRole('button', { name: /^Sign in$/i });
    fireEvent.click(submitBtn);
    expect(screen.getByRole('button', { name: /Signing in/i })).toBeDisabled();
    // Clicking again while inflight does NOT trigger a duplicate request
    fireEvent.click(screen.getByRole('button', { name: /Signing in/i }));
    expect(callCount).toBe(1);

    // Complete first request with 403 suspended
    resolveDelayed(jsonRes({ message: 'Account suspended by platform compliance.' }, 403));
    expect(await screen.findByText(/suspended or disabled/i)).toBeInTheDocument();

    // Second attempt: network failure
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(await screen.findByText('Authentication service unavailable')).toBeInTheDocument();
    expect(screen.getByText(/Unable to reach the authentication service/i)).toBeInTheDocument();

    // Third attempt: 200 payload with suspended status must still fail closed
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));
    expect(await screen.findByText(/suspended or disabled/i)).toBeInTheDocument();
  });

  it('renders /forgot-password with honest unavailable recovery state when backend is disconnected', async () => {
    window.history.pushState({}, '', '/forgot-password');
    render(<App initialAuthenticated={false} />);
    expect(await screen.findByRole('heading', { name: 'Reset password' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.click(screen.getByRole('button', { name: /Request reset link/i }));
    expect(await screen.findByText('Password recovery unavailable')).toBeInTheDocument();
  });

  it('routes organizer, admin, sub_admin to /organizer/dashboard and gate_staff to /organizer/scanner without dev shortcuts', async () => {
    for (const [email, backendRole, roleLabel, expectedHeading] of [
      ['organizer@ticketwale.com', 'ORGANIZER', 'Organizer', 'Dashboard'],
      ['admin@ticketwale.com', 'ADMIN', 'Admin', 'Dashboard'],
      ['sub_admin@ticketwale.com', 'SUB_ADMIN', 'Sub Admin', 'Dashboard'],
      ['staff@ticketwale.com', 'GATE_STAFF', 'Gate Staff', 'Gate Scanner & Verification'],
    ] as const) {
      window.localStorage.clear();
      window.sessionStorage.clear();
      const mockFetch: typeof fetch = async (input) => {
        if (String(input).includes('/api/super-admin/auth/login')) {
          return jsonRes({ ok: true, role: backendRole, token: `tok-${backendRole}` }, 200);
        }
        return jsonRes({}, 200);
      };

      window.history.pushState({}, '', '/login');
      const { unmount } = render(
        <App
          initialAuthenticated={false}
          apiBaseUrlOverride="https://api.ticketwale.test"
          fetchImpl={mockFetch}
        />
      );

      expect(screen.queryByText(/Dev Role Shortcuts/i)).not.toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: email } });
      fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Abcd@123' } });
      fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

      expect(await screen.findByRole('heading', { name: expectedHeading })).toBeInTheDocument();
      expect(screen.getAllByText(roleLabel).length).toBeGreaterThanOrEqual(1);
      expect(window.localStorage.getItem('tw_super_admin_session_v1')).toBeNull();
      unmount();
    }
  });

  it('denies access safely when backend returns an unknown role', async () => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    const mockFetch: typeof fetch = async (input) => {
      if (String(input).includes('/api/super-admin/auth/login')) {
        return jsonRes({ ok: true, role: 'UNKNOWN_EXTERNAL_ROLE', token: 'tok-unknown' }, 200);
      }
      return jsonRes({}, 200);
    };

    window.history.pushState({}, '', '/login');
    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
        fetchImpl={mockFetch}
      />
    );

    fireEvent.change(screen.getByLabelText(/Email address/i), { target: { value: 'stranger@ticketwale.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Abcd@123' } });
    fireEvent.click(screen.getByRole('button', { name: /^Sign in$/i }));

    expect(await screen.findByText(/unrecognized account role/i)).toBeInTheDocument();
  });
});
