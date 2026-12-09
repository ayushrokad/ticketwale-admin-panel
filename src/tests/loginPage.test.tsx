import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

function jsonRes(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Ticketwale Super Admin Login Page & Auth Flow', () => {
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

  it('redirects unauthenticated users from protected routes to /login and redirects authenticated users away from /login', async () => {
    window.history.pushState({}, '', '/organizations');
    const { unmount } = render(<App initialAuthenticated={false} />);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Sign up' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /SSO/i })).not.toBeInTheDocument();
    unmount();

    window.history.pushState({}, '', '/login');
    render(<App initialAuthenticated />);
    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
  });

  it('validates empty/invalid fields and toggles password visibility accessibly', async () => {
    window.history.pushState({}, '', '/login');
    render(<App initialAuthenticated={false} />);
    expect(await screen.findByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));
    expect(screen.getByText('Work email is required.')).toBeInTheDocument();
    expect(screen.getByText('Password is required.')).toBeInTheDocument();

    const emailInput = screen.getByLabelText(/Work email/i);
    fireEvent.change(emailInput, { target: { value: 'invalid-email' } });
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));
    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();

    const pwInput = screen.getByPlaceholderText('Enter your password') as HTMLInputElement;
    expect(pwInput.type).toBe('password');
    const toggleBtn = screen.getByRole('button', { name: 'Show password' });
    expect(toggleBtn).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(toggleBtn);
    expect(pwInput.type).toBe('text');
    expect(screen.getByRole('button', { name: 'Hide password' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('handles unavailable backend, 401 errors, successful login, and logout session clearing', async () => {
    window.history.pushState({}, '', '/login');
    const { unmount } = render(<App initialAuthenticated={false} />);
    fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Secret123!' } });
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));
    expect(await screen.findByText('Authentication service unavailable')).toBeInTheDocument();
    unmount();

    let failNext = true;
    const mockFetch: typeof fetch = async (input) => {
      if (String(input).includes('/api/super-admin/auth/login')) {
        if (failNext) return jsonRes({ message: 'Invalid credentials' }, 401);
        return jsonRes({ role: 'super_admin' }, 200);
      }
      return jsonRes({}, 501);
    };

    window.history.pushState({}, '', '/login');
    render(
      <App
        initialAuthenticated={false}
        apiBaseUrlOverride="https://api.ticketwale.test"
        fetchImpl={mockFetch}
      />
    );

    fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'WrongPass' } });
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));
    expect(await screen.findByText('Sign-in failed')).toBeInTheDocument();

    failNext = false;
    fireEvent.click(screen.getByRole('checkbox', { name: 'Remember me' }));
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'CorrectPass!' } });
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));

    expect(await screen.findByRole('heading', { name: 'Main Dashboard' })).toBeInTheDocument();
    const stored = window.localStorage.getItem('tw_super_admin_session_v1') ?? '';
    expect(stored).toContain('admin@ticketwale.in');
    expect(stored).not.toContain('CorrectPass!');

    fireEvent.click(screen.getByRole('button', { name: 'Open Super Admin account menu' }));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Welcome back' })).toBeInTheDocument();
    });
    expect(window.localStorage.getItem('tw_super_admin_session_v1')).toBeNull();
  });

  it('renders /forgot-password with honest unavailable recovery state when backend is disconnected', async () => {
    window.history.pushState({}, '', '/forgot-password');
    render(<App initialAuthenticated={false} />);
    expect(await screen.findByRole('heading', { name: 'Reset password' })).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: 'admin@ticketwale.in' } });
    fireEvent.click(screen.getByRole('button', { name: /Request reset link/i }));
    expect(await screen.findByText('Password recovery unavailable')).toBeInTheDocument();
  });

  it('routes organizer, admin, sub_admin to /organizer/dashboard and gate_staff to /organizer/scanner without dev shortcuts', async () => {
    for (const [email, backendRole, roleLabel, expectedHeading] of [
      ['organizer@ticketwale.com', 'ORGANIZER', 'Organizer', 'Organizer Dashboard'],
      ['admin@ticketwale.com', 'ADMIN', 'Admin', 'Organizer Dashboard'],
      ['sub_admin@ticketwale.com', 'SUB_ADMIN', 'Sub Admin', 'Organizer Dashboard'],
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

      fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: email } });
      fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Abcd@123' } });
      fireEvent.click(screen.getByRole('button', { name: /Log in/i }));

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

    fireEvent.change(screen.getByLabelText(/Work email/i), { target: { value: 'stranger@ticketwale.com' } });
    fireEvent.change(screen.getByPlaceholderText('Enter your password'), { target: { value: 'Abcd@123' } });
    fireEvent.click(screen.getByRole('button', { name: /Log in/i }));

    expect(await screen.findByText(/unrecognized account role/i)).toBeInTheDocument();
  });
});
